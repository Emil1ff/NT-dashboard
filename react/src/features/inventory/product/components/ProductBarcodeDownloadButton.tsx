'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectProducts } from '@core/store/slices/productSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';

export function ProductBarcodeDownloadButton() {
  const products = useAppSelector(selectProducts);
  const { t } = useI18n();
  function download() {
    const content = products.map((product) => `${product.name}\t${product.barcode}`).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'product-barcodes.txt';
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Button size='sm' onClick={download}>
      <Icons.barcode data-icon='inline-start' />
      {t('product.management.downloadBarcodes')}
    </Button>
  );
}
