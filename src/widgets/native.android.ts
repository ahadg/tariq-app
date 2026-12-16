// Hands the plan to modules/home-widgets, which draws it and wakes at each change.
import { requireOptionalNativeModule } from 'expo';
import type { WidgetPlan } from './types';

const native = requireOptionalNativeModule<{ setPlan: (json: string) => void }>('HomeWidgets');

export const showWidgets = (plan: WidgetPlan) => native?.setPlan(JSON.stringify(plan));
