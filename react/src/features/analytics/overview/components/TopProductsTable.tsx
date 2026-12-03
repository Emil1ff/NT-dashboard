'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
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
import type { TopProduct } from '@services/api/overview/overviewTypes';

interface TopProductsTableProps {
  products: TopProduct[];
  titleKey?: TranslationKey;
  descriptionKey?: TranslationKey;
}

export function TopProductsTable({
  products,
  titleKey = 'overview.topProducts',
  descriptionKey = 'overview.topProductsDescription'
}: TopProductsTableProps) {
  const { locale, t } = useI18n();

  return (
    <Card className='group/table will-change-[translate] transition-[translate,box-shadow,background-color,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:bg-muted/10 hover:shadow-lg motion-reduce:translate-none motion-reduce:transition-none'>
      <CardHeader>
        <CardTitle className='transition-colors duration-300 group-hover/table:text-primary motion-reduce:transition-none'>
          {t(titleKey)}
        </CardTitle>
        <CardDescription>{t(descriptionKey)}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('overview.productCode')}</TableHead>
              <TableHead>{t('overview.productName')}</TableHead>
              <TableHead className='text-right'>{t('overview.netSalesAmount')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length ? (
              products.map((product) => (
                <TableRow
                  key={product.id}
                  className='group/row transition-[background-color,box-shadow] duration-200 ease-out hover:bg-muted/60 hover:shadow-[inset_3px_0_0_var(--primary)] motion-reduce:transition-none'
                >
                  <TableCell className='font-mono text-xs'>{product.code}</TableCell>
                  <TableCell className='font-medium transition-colors duration-200 group-hover/row:text-primary motion-reduce:transition-none'>
                    {product.name}
                  </TableCell>
                  <TableCell className='text-right font-medium tabular-nums transition-[translate,color] duration-200 group-hover/row:translate-x-0.5 group-hover/row:text-primary motion-reduce:translate-none motion-reduce:transition-none'>
                    {formatCurrency(locale, product.salesAmount)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} className='h-24 text-center text-muted-foreground'>
                  {t('overview.noProducts')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
