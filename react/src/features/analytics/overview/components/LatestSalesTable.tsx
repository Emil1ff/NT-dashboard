'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, formatNumber, type TranslationKey } from '@core/i18n/i18n';
import { Badge } from '@shared/components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import type { LatestSale, LatestSaleColumn } from '@services/api/overview/overviewTypes';

const columnLabels: Record<LatestSaleColumn, TranslationKey> = {
  rowNumber: 'overview.latestSales.rowNumber',
  invoiceId: 'overview.latestSales.invoiceId',
  date: 'overview.latestSales.date',
  customer: 'overview.latestSales.customer',
  total: 'overview.latestSales.total',
  paid: 'overview.latestSales.paid',
  paymentType: 'overview.latestSales.paymentType',
  status: 'overview.latestSales.status'
};

const paymentLabels: Record<string, TranslationKey> = {
  cash: 'overview.payment.cash',
  card: 'overview.payment.card',
  online: 'overview.payment.card',
  bank: 'overview.payment.bank'
};

const statusLabels: Record<string, TranslationKey> = {
  pending: 'overview.saleStatus.pending',
  paid: 'overview.saleStatus.paid',
  partially_paid: 'overview.saleStatus.partiallyPaid',
  canceled: 'overview.saleStatus.canceled'
};

export function LatestSalesTable({
  sales,
  columns
}: {
  sales: LatestSale[];
  columns: LatestSaleColumn[];
}) {
  const { locale, t } = useI18n();

  function content(sale: LatestSale, column: LatestSaleColumn) {
    if (column === 'rowNumber') return formatNumber(locale, sale.rowNumber ?? 0);
    if (column === 'invoiceId') return sale.invoiceId ? `#${sale.invoiceId}` : '—';
    if (column === 'date') return sale.date || '—';
    if (column === 'customer') return sale.customer || '—';
    if (column === 'total') return formatCurrency(locale, sale.total ?? 0);
    if (column === 'paid') return formatCurrency(locale, sale.paid ?? 0);
    if (column === 'paymentType') {
      const value = sale.paymentType?.toLocaleLowerCase() ?? '';
      return paymentLabels[value] ? t(paymentLabels[value]) : sale.paymentType || '—';
    }
    const value = sale.status?.toLocaleLowerCase() ?? '';
    return (
      <Badge variant={value === 'canceled' ? 'destructive' : 'secondary'}>
        {statusLabels[value] ? t(statusLabels[value]) : sale.status || '—'}
      </Badge>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('overview.latestSales.title')}</CardTitle>
        <CardDescription>{t('overview.latestSales.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={column}
                  className={column === 'total' || column === 'paid' ? 'text-right' : undefined}
                >
                  {t(columnLabels[column])}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.length ? (
              sales.map((sale, index) => (
                <TableRow key={sale.invoiceId ?? index}>
                  {columns.map((column) => (
                    <TableCell
                      key={column}
                      className={
                        column === 'total' || column === 'paid'
                          ? 'text-right font-medium tabular-nums'
                          : undefined
                      }
                    >
                      {content(sale, column)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={Math.max(1, columns.length)}
                  className='h-24 text-center text-muted-foreground'
                >
                  {t('overview.latestSales.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
