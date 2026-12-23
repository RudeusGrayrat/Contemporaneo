export const annualPlanSuffix = "-annual";
export const annualSavingsPercent = 20;

export function annualPlanCode(monthlyPlanCode: string) {
  return `${monthlyPlanCode}${annualPlanSuffix}`;
}

export function annualPlanPrice(monthlyPriceCents: number) {
  return Math.round(monthlyPriceCents * 12 * (1 - annualSavingsPercent / 100));
}

export function monthlyPlanCode(planCode: string) {
  return planCode.endsWith(annualPlanSuffix)
    ? planCode.slice(0, -annualPlanSuffix.length)
    : null;
}
