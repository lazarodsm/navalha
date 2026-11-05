export const cycles = {
  monthly: { label: "Mensal", months: 1, discount: 0 },
  half: { label: "Semestral", months: 6, discount: 15 },
  yearly: { label: "Anual", months: 12, discount: 30 },
};
export const plans = [
  { name: "1 profissional", monthly: 6990, ids: { monthly: "price_1UYZm0B4LAhNXVMmxpCun2uO", half: "price_1UYZmeB4LAhNXVMm3bGWe2MD", yearly: "price_1UYZmgB4LAhNXVMmZlLH3zpK" } },
  { name: "2 a 5 profissionais", monthly: 9990, ids: { monthly: "price_1UYZm9B4LAhNXVMm1Ie3C00m", half: "price_1UYZmsB4LAhNXVMmi0znf6Dq", yearly: "price_1UYZmvB4LAhNXVMmyK1PenBL" } },
  { name: "6 a 15 profissionais", monthly: 15990, ids: { monthly: "price_1UYZmEB4LAhNXVMmSZL3POfI", half: "price_1UYZn2B4LAhNXVMmZ7cZn0EJ", yearly: "price_1UYZn4B4LAhNXVMmbBb10qz8" } },
];
export function total(plan, cycle) {
  return Math.round(plan.monthly * cycle.months * (100 - cycle.discount) / 100);
}
export const reais = cents => (cents / 100).toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
