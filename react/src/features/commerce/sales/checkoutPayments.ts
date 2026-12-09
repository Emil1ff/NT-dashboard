import type { SalePaymentAllocation, SalePaymentType } from '@services/api/sales/salesTypes';

const allocationOrder = ['card', 'bank', 'cash'] satisfies SalePaymentType[];

export type SplitPaymentInputs = Partial<Record<SalePaymentType, string>>;

export function paymentCents(value: number | string | undefined): number {
  return Math.max(0, Math.round((Number(value) || 0) * 100));
}

export function summarizeSplitPayments(
  inputs: SplitPaymentInputs,
  total: number,
  allowCashChange: boolean
) {
  let remaining = paymentCents(total);
  let receivedTotal = 0;
  let cashChange = 0;
  let invalid = false;
  const allocations: SalePaymentAllocation[] = [];

  for (const type of allocationOrder) {
    const received = paymentCents(inputs[type]);
    if (received === 0) continue;
    if (remaining === 0 || (received > remaining && (type !== 'cash' || !allowCashChange))) {
      invalid = true;
    }
    const applied = Math.min(received, remaining);
    remaining -= applied;
    receivedTotal += received;
    if (type === 'cash' && allowCashChange) cashChange = received - applied;
    allocations.push({ type, amount: applied / 100, received: received / 100 });
  }

  return {
    allocations,
    received: receivedTotal / 100,
    debt: remaining / 100,
    change: cashChange / 100,
    invalid
  };
}
