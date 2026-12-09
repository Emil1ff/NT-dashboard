import type { HeldSale, HeldSaleDraft } from '@services/api/sales/salesTypes';

export interface CheckoutDraftSnapshot {
  form: HeldSaleDraft;
  paidInput: string | null;
  reservation: { cart: HeldSale; items: string } | null;
  submission: { payload: string; key: string } | null;
  orderedDraftVersion?: number;
  orderedDraftWrite?: { id: string; fingerprint: string; version?: number } | null;
}

export function readCheckoutDraft(key: string): CheckoutDraftSnapshot | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as CheckoutDraftSnapshot | null;
    return Array.isArray(saved?.form?.items) && saved.form.items.length > 0 ? saved : null;
  } catch {
    return null;
  }
}

export function saveCheckoutDraft(key: string, snapshot: CheckoutDraftSnapshot | null): void {
  if (!key) return;
  try {
    if (snapshot?.form.items.length) sessionStorage.setItem(key, JSON.stringify(snapshot));
    else sessionStorage.removeItem(key);
  } catch {
    // Checkout stays usable if the browser disallows session storage.
  }
}
