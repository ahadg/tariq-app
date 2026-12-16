// Web has no home-screen widgets. See native.ios.tsx and native.android.ts.
// This file has to be .tsx: Metro tries every .ts name first, so native.ts would win over native.ios.tsx.
import type { WidgetPlan } from './types';

export const showWidgets: (plan: WidgetPlan) => void = () => {};
