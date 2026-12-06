import { posRequest } from '@services/api/pos/posClient';

export interface ExpenseMutation {
  category: number;
  title: string;
  date: string;
  paymentType: 'cash' | 'bank' | 'online';
  itemName: string;
  quantity: number;
  amount: number;
  notes: string;
}

export interface CashOperationMutation {
  operationDate: string;
  direction: 'inflow' | 'outflow';
  paymentType: 'cash' | 'bank' | 'online';
  amount: number;
  notes: string;
}

interface ExpenseCreateOptions {
  categories: { id: number; name: string }[];
  missing_fields: string[];
  can_edit_notes: boolean;
}

export function getExpenseCreateOptions(signal?: AbortSignal): Promise<ExpenseCreateOptions> {
  return posRequest('api/v100/admin/expenses/create-options', { signal });
}

export function createExpense(values: ExpenseMutation, submissionKey: string): Promise<unknown> {
  return posRequest('api/v100/admin/expenses', {
    method: 'POST',
    body: JSON.stringify({
      category: values.category,
      title: values.title,
      date: values.date,
      payment_type: values.paymentType,
      data: [
        {
          item_name: values.itemName || values.title,
          item_qty: values.quantity,
          amount: values.amount
        }
      ],
      notes: values.notes || undefined,
      submission_key: submissionKey
    })
  });
}

export function createCashOperation(
  values: CashOperationMutation,
  submissionKey: string
): Promise<unknown> {
  return posRequest('api/v100/admin/cash-operations', {
    method: 'POST',
    body: JSON.stringify({
      operation_date: values.operationDate,
      direction: values.direction,
      payment_type: values.paymentType,
      amount: values.amount,
      notes: values.notes,
      submission_key: submissionKey
    })
  });
}
