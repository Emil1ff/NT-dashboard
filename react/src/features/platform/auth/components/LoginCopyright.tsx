'use client';

import { useEffect, useState } from 'react';
import { getCopyrightYear } from '@features/platform/auth/utils/getCopyrightYear';
import styles from './loginExperience.module.css';
import { useI18n } from '@core/i18n/I18nProvider';

export function LoginCopyright({ initialYear }: { initialYear: number }) {
  const [year, setYear] = useState(initialYear);
  const { t } = useI18n();

  useEffect(() => {
    function updateYear() {
      setYear(getCopyrightYear());
    }
    updateYear();
    const timer = window.setInterval(updateYear, 60_000);
    document.addEventListener('visibilitychange', updateYear);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', updateYear);
    };
  }, []);

  return (
    <footer className={styles.copyright}>
      <span>{t('auth.copyright', { year })}</span>
      {' | '}
      <span>
        {t('auth.designedBy')}:{' '}
        <a href='https://mibs.az/' target='_blank' rel='noopener noreferrer'>
          MİB Solution
        </a>
      </span>
    </footer>
  );
}
