import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';
import { BrandLogo } from '@shared/components/BrandLogo';
import styles from './appSplash.module.css';

export function AppSplash({
  fullscreen = false,
  locale = 'az'
}: {
  fullscreen?: boolean;
  locale?: 'az' | 'en' | 'ru';
}) {
  const { t } = useSharedI18n();
  const caption = {
    az: 'İşinizin ritmini bir yerdə idarə edin.',
    en: 'Your business, in one connected place.',
    ru: 'Ваш бизнес — в едином пространстве.'
  }[locale];

  return (
    <div
      className={styles.splash}
      data-fullscreen={fullscreen}
      role='status'
      aria-live='polite'
      aria-busy='true'
    >
      <div className={styles.grid} aria-hidden='true' />
      <div className={styles.content}>
        <div className={styles.emblem}>
          <div className={styles.orbit} aria-hidden='true' />
          <div className={styles.logo}>
            <BrandLogo preload className={styles.brand} />
          </div>
        </div>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>MIB POS</span>
          <p className={styles.caption}>{caption}</p>
        </div>
        <div className={styles.loading}>
          <div className={styles.track} aria-hidden='true'>
            <span />
          </div>
          <span className={styles.label}>{t('common.loading')}</span>
        </div>
      </div>
    </div>
  );
}
