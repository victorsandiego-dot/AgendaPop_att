// Re-export from plans.ts for backward compatibility
export { getPlanConfig, isFreePlan, hasReachedLimit, updatePlan, getMonthlyAppointmentCount, checkAppointmentLimit, checkProfessionalLimit, PLANS } from './plans';
export type { PlanType, PlanConfig } from './plans';
// Keep PlanType alias
export type Plan = import('./plans').PlanConfig;
