'use client';

import { useEffect, useState } from 'react';
import { getCopyrightYear } from '@features/auth/utils/getCopyrightYear';
import styles from './loginExperience.module.css';

export function LoginCopyright({ initialYear }: { initialYear: number }) {
  const [year, setYear] = useState(initialYear);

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
      <span>© {year} Bütün hüquqlar qorunur</span>
      {' | '}
      <span>
        Dizayn və Hazırlayan:{' '}
        <a href='https://mibs.az/' target='_blank' rel='noopener noreferrer'>
          MİB Solution
        </a>
      </span>
    </footer>
  );
}
