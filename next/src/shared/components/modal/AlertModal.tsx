'use client';
import { Button } from '@shared/components/ui/Button';
import { Modal } from '@shared/components/ui/Modal';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
}

export function AlertModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  title,
  description,
  confirmLabel
}: AlertModalProps) {
  const { t } = useSharedI18n();

  return (
    <Modal
      title={title ?? t('confirmation.title')}
      description={description ?? t('confirmation.description')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className='flex w-full items-center justify-end space-x-2 pt-6'>
        <Button variant='outline' onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <LoadingButton loading={loading} type='button' variant='destructive' onClick={onConfirm}>
          {confirmLabel ?? t('common.continue')}
        </LoadingButton>
      </div>
    </Modal>
  );
}
