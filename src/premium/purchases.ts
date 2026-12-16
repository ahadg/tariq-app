// Tariq+ subscriptions through the App Store and Google Play, with RevenueCat.
//
// Prices, periods and the free trial all come from the store products in RevenueCat's
// current offering; nothing about them is written in the app. Set the two PUBLIC SDK
// keys (RevenueCat > API keys) as environment variables:
//   EXPO_PUBLIC_REVENUECAT_IOS_KEY, EXPO_PUBLIC_REVENUECAT_ANDROID_KEY
// Without a key nothing can be bought, and nothing is unlocked either.
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import { onSignOut, useAccount } from '@/server/account';
import { api } from '@/server/api';
import { useEntitlementStore, type Grant } from './entitlement';

const KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});
/** The entitlement's identifier in RevenueCat. The server's PLUS_ENTITLEMENT_ID must be the same. */
const ENTITLEMENT = 'plus';

// Loaded only when there is a key, so a build without the native module still runs.
const sdk = () => require('react-native-purchases') as typeof import('react-native-purchases');
const rc = () => sdk().default;

export const purchasesReady = () => !!KEY;

export type Plan = {
  id: string;
  /** "Yearly" */
  title: string;
  /** "$29.99" */
  price: string;
  /** "year" */
  per: string;
  /** "$2.49", for plans longer than a month */
  perMonth: string | null;
  /** "3-day", when this person can still get the free trial */
  trial: string | null;
  pkg: PurchasesPackage;
};

/* ---------- who is signed in ---------- */

let started: Promise<void> | null = null;
let currentUser: string | null = null;

function take(info: CustomerInfo) {
  const e = info.entitlements.active[ENTITLEMENT];
  useEntitlementStore.getState().setStore(e ? { active: true, expiresAt: e.expirationDate, trial: e.periodType === 'TRIAL', willRenew: e.willRenew } : null);
  return !!e;
}

/** Tells RevenueCat which Tariq account this is, so the server can match its purchases. */
async function identify(userId: string) {
  if (!started) {
    currentUser = userId;
    rc().configure({ apiKey: KEY!, appUserID: userId });
    rc().addCustomerInfoUpdateListener((info) => {
      if (currentUser) take(info);
    });
    started = Promise.resolve();
  } else if (currentUser !== userId) {
    currentUser = userId;
    await rc().logIn(userId);
  }
  // The store says yes but our server doesn't know yet (e.g. a missed webhook): have it look.
  if (take(await rc().getCustomerInfo()) && !useEntitlementStore.getState().server?.active) await tellServer();
}

/** The server asks RevenueCat itself, so Tariq+ works at once and can't be faked from the app. */
async function tellServer() {
  const plus = await api<Grant>('/billing/refresh', { method: 'POST' }).catch(() => null);
  if (!plus) return;
  useEntitlementStore.getState().setServer(plus);
  useAccount.setState({ plus: plus.active });
}

/** Mounted once while signed in. */
export function usePurchasesSync() {
  const userId = useAccount((a) => a.userId);
  useEffect(() => {
    if (userId && purchasesReady()) identify(userId).catch(() => {});
  }, [userId]);
}

onSignOut.push(() => {
  currentUser = null;
  useEntitlementStore.getState().clear();
  if (started) rc().logOut().catch(() => {});
});

async function ensure() {
  if (!purchasesReady()) throw new Error('Subscriptions aren’t available in this version of the app yet.');
  const userId = useAccount.getState().userId;
  if (!userId) throw new Error('Sign in first.');
  if (currentUser !== userId) await identify(userId);
}

/* ---------- plans ---------- */

const UNIT: Record<string, string> = { D: 'day', W: 'week', M: 'month', Y: 'year' };

/** "P1Y" to { n: 1, unit: 'year' } */
export function period(iso: string | null | undefined) {
  const m = /^P(\d+)([DWMY])$/.exec(iso ?? '');
  return m ? { n: Number(m[1]), unit: UNIT[m[2]] } : null;
}
const perText = (p: ReturnType<typeof period>) => (!p ? '' : p.n === 1 ? p.unit : `${p.n} ${p.unit}s`);
const titleText = (p: ReturnType<typeof period>) =>
  !p ? 'Tariq+' : p.n === 1 ? { day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly' }[p.unit]! : `Every ${p.n} ${p.unit}s`;

/** What can be bought, longest period first. Empty when the store products aren't set up. */
export async function loadPlans(): Promise<Plan[]> {
  await ensure();
  const offer = (await rc().getOfferings()).current;
  const packages = (offer?.availablePackages ?? []).filter((p) => p.product.subscriptionPeriod);
  if (!packages.length) return [];
  // On iPhone the product always lists its trial, so ask who can still have it.
  // Google Play only lists offers this person can get.
  const eligible =
    Platform.OS === 'ios' ? await rc().checkTrialOrIntroductoryPriceEligibility(packages.map((p) => p.product.identifier)).catch(() => null) : null;
  const trialOf = (p: PurchasesPackage) => {
    if (Platform.OS === 'android') return period(p.product.defaultOption?.freePhase?.billingPeriod.iso8601);
    const intro = p.product.introPrice;
    const can = eligible?.[p.product.identifier]?.status === sdk().INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE;
    return intro && intro.price === 0 && can ? period(intro.period) : null;
  };
  const days = (p: PurchasesPackage) => {
    const x = period(p.product.subscriptionPeriod);
    return x ? x.n * { day: 1, week: 7, month: 30, year: 365 }[x.unit]! : 0;
  };
  return [...packages]
    .sort((a, b) => days(b) - days(a))
    .map((pkg) => {
      const per = period(pkg.product.subscriptionPeriod);
      const trial = trialOf(pkg);
      return {
        id: pkg.identifier,
        title: titleText(per),
        price: pkg.product.priceString,
        per: perText(per),
        perMonth: days(pkg) > 31 ? pkg.product.pricePerMonthString : null,
        trial: trial ? `${trial.n}-${trial.unit}` : null,
        pkg,
      };
    });
}

/* ---------- buying ---------- */

/** 'pending': a parent or a slow payment still has to approve it. */
export async function buy(plan: Plan): Promise<'done' | 'cancelled' | 'pending'> {
  await ensure();
  const codes = sdk().PURCHASES_ERROR_CODE;
  try {
    const { customerInfo } = await rc().purchasePackage(plan.pkg);
    const ok = take(customerInfo);
    await tellServer();
    if (!ok && !useEntitlementStore.getState().server?.active) throw new Error('The payment went through, but Tariq+ isn’t on yet. Tap Restore purchases in a minute.');
    return 'done';
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === codes.PURCHASE_CANCELLED_ERROR) return 'cancelled';
    if (code === codes.PAYMENT_PENDING_ERROR) return 'pending';
    throw e;
  }
}

/** True when an active Tariq+ subscription was found on this store account. */
export async function restore(): Promise<boolean> {
  await ensure();
  const found = take(await rc().restorePurchases());
  await tellServer();
  return found;
}

/** The store's own page for changing or cancelling the subscription. */
export async function manageSubscription() {
  await ensure();
  const url = (await rc().getCustomerInfo()).managementURL;
  await Linking.openURL(url ?? (Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions'));
}
