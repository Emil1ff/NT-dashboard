import { getSaleReceiptHtml } from '@services/api/sales/salesApi';
import { printHtmlDocument } from '@shared/lib/printHtmlDocument';

export async function printSaleReceipt(invoiceId: number, title: string): Promise<void> {
  await printHtmlDocument(await getSaleReceiptHtml(invoiceId), title);
}
