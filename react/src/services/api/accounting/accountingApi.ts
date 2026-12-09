import { posRequest } from '@services/api/pos/posClient';

export interface ExpenseMutation {
  category: number;
  title: string;
  date: string;
  paymentType?: 'cash' | 'bank' | 'online';
  items: { item_name: string; item_qty: number; amount: number; note?: string }[];
  notes?: string;
  files: File[];
}

export interface CashOperationMutation {
  operationDate: string;
  direction: 'inflow' | 'outflow';
  paymentType: 'cash' | 'bank' | 'online';
  amount: number;
  notes: string;
  transferOperation?: 'account_to_cash' | 'cash_to_account';
}

export interface CashOperationOptions {
  date: string;
  can_adjust: boolean;
  can_transfer: boolean;
  can_edit_date: boolean;
  can_edit_payment_type: boolean;
  can_edit_transfer: boolean;
  can_edit_notes: boolean;
}

export function getCashOperationOptions(signal?: AbortSignal) {
  return posRequest<CashOperationOptions>('api/v100/admin/cash-operations/create-options', {
    signal
  });
}

export type CashPaymentMethod = CashOperationMutation['paymentType'];
export type LiabilityPaymentTarget =
  | { type: 'supplier_liability'; id: number }
  | { type: 'expense_liability'; id: number };

export interface FinancePayment {
  amount: number;
  paymentType: CashPaymentMethod;
  date?: string;
  notes?: string;
  bankInfo?: { ac_no?: string; t_no?: string; date?: string };
}

export interface InvoicePaymentOptions {
  payment_methods: CashPaymentMethod[];
  date: string;
  can_edit_date: boolean;
  can_edit_notes: boolean;
  can_edit_bank_info: boolean;
  due_amount: number | null;
}

export function getInvoicePaymentOptions(invoiceId: number, signal?: AbortSignal) {
  return posRequest<InvoicePaymentOptions>(
    'api/v100/admin/invoices/' + invoiceId + '/payment-options',
    { signal }
  );
}

export function collectInvoicePayment(
  invoiceId: number,
  payment: FinancePayment,
  submissionKey: string
) {
  return posRequest('api/v100/admin/invoices/make-payment/' + invoiceId, {
    method: 'POST',
    body: JSON.stringify({
      last_paid: payment.amount,
      payment_type: payment.paymentType,
      date: payment.date,
      notes: payment.notes,
      bank_info: payment.bankInfo,
      submission_key: submissionKey
    })
  });
}

export function settleLiability(
  target: LiabilityPaymentTarget,
  payment: FinancePayment,
  submissionKey: string
) {
  return posRequest<{ id: number }>('api/v100/admin/cash-operations/settlements', {
    method: 'POST',
    body: JSON.stringify({
      supplier_id: target.type === 'supplier_liability' ? target.id : undefined,
      expense_id: target.type === 'expense_liability' ? target.id : undefined,
      settlement_type: target.type,
      direction: 'outflow',
      operation_date: payment.date,
      amount: payment.amount,
      payment_type: payment.paymentType,
      notes: payment.notes,
      submission_key: submissionKey
    })
  });
}

export interface ExpenseFormOptions {
  categories: { id: number; name: string }[];
  missing_fields: string[];
  can_edit_notes: boolean;
  can_edit_item_note: boolean;
  can_add_files: boolean;
  record?: {
    id: number;
    title?: string | null;
    date?: string | null;
    category_id?: number | null;
    payment_type?: ExpenseMutation['paymentType'];
    notes?: string | null;
  };
  items?: {
    id: number;
    item_name?: string;
    item_qty?: string | number | null;
    amount?: string | number | null;
    note?: string | null;
  }[];
  financial_locked?: boolean;
}

export function getExpenseFormOptions(expenseId?: number, signal?: AbortSignal) {
  return posRequest<ExpenseFormOptions>(
    expenseId
      ? 'api/v100/admin/expenses/' + expenseId + '/edit-options'
      : 'api/v100/admin/expenses/create-options',
    { signal }
  );
}

export function saveExpense(values: ExpenseMutation, submissionKey: string, expenseId?: number) {
  const body = new FormData();
  if (expenseId) body.set('_method', 'PUT');
  body.set('category', String(values.category));
  body.set('title', values.title);
  body.set('date', values.date);
  if (values.paymentType) body.set('payment_type', values.paymentType);
  if (values.notes !== undefined) body.set('notes', values.notes);
  if (!expenseId) body.set('submission_key', submissionKey);
  values.items.forEach((item, index) => {
    for (const [key, value] of Object.entries(item)) {
      if (value !== undefined) body.set('data[' + index + '][' + key + ']', String(value));
    }
  });
  values.files.forEach((file) => body.append('files[]', file));
  return posRequest(
    expenseId ? 'api/v100/admin/expenses/' + expenseId : 'api/v100/admin/expenses',
    {
      method: 'POST',
      body
    }
  );
}

export function getExpenseDetail(expenseId: number, signal?: AbortSignal) {
  return posRequest<Record<string, unknown>>('api/v100/admin/expenses/' + expenseId, { signal });
}

export function deleteExpense(expenseId: number) {
  return posRequest('api/v100/admin/expenses/' + expenseId, { method: 'DELETE' });
}

export function deleteExpenseFile(fileId: number) {
  return posRequest('api/v100/admin/expenses/file/delete/' + fileId, { method: 'DELETE' });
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
      notes: values.notes || undefined,
      transfer_operation: values.transferOperation,
      submission_key: submissionKey
    })
  });
}

export function createExpenseCategory(name: string) {
  return posRequest<{ id: number; name?: string }>('api/v100/admin/expenses-categories', {
    method: 'POST',
    body: JSON.stringify({ name, status: 'active' })
  });
}
