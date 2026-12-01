# Tariq – The Road to Jannah

This is an Expo (SDK 58) and expo-router app. It was converted from the Google Stitch exports in `../stitch_tariq_islamic_journey_widgets`.

```bash
npm install
npx expo start        # then press i (iOS), a (Android) or w (web)
```

## Screens

| Route | Stitch source | Tier |
|---|---|---|
| `/` (Tariq tab) | the_soul_s_journey_grave_of_light, plus the banner and mood row from dynamic_island_the_mortal_path | Free |
| `/prayer` | prayer_sacred_horizons | Free |
| `/tasbih` | tasbih_remembrance_counter | Free |
| `/jannah` | the_8_gates_of_jannah (2 gates free, the other 6 locked) | Free + Tariq+ |
| `/profile` | profile_spiritual_ledger (Qada, Wasiyyah and analytics locked) | Free + Tariq+ |
| `/deeds` | deeds_of_light_jannah_keys | Tariq+ |
| `/garden` | rawdah_quest_the_garden_of_istighfar_light | Tariq+ |
| `/suhbah` | suhbah_spiritual_companions | Tariq+ |
| `/companion/[id]` | companion_profile_spiritual_ledger | Tariq+ |
| `/paywall` (modal) | (new) | – |

These were not converted: the iOS widget, StandBy and Dynamic Island galleries need native WidgetKit work. The Arabic RTL and Tahajjud-alerts variants of Home were also left out.

## Free / paid gating

- `src/premium/features.ts` is the single map that marks each feature as `free` or `premium`. It also holds `TRIAL_DAYS`.
- `src/premium/EntitlementContext.tsx` holds the `free | trial | premium` status and exposes `hasAccess(feature)`. It is a **local stub with no real payments**. To add billing (RevenueCat, StoreKit…), replace `startTrial`, `purchase` and `restore` here, and the screens don't change.
- `src/premium/PremiumGate.tsx` provides three pieces:
  - `<PremiumGate feature>` wraps a whole paid screen.
  - `<LockedSection feature>` locks one section inside a free screen.
  - `<PremiumBadge>` marks the entry points that lead to paid screens.
- In dev builds, the paywall has a "reset to free tier" button.

## Layout

```
src/app/          routes (expo-router)
src/components/   shared UI (Card, Pill, GoldButton, Ring, PrayerRow…)
src/theme/        design tokens from the Stitch DESIGN.md
src/data/         mock data + in-memory prayer log
src/premium/      tier map, entitlement state, gate components
```

All data is currently mock. Prayer times, Qibla and persistence are marked as next steps.
