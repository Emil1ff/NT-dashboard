'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from '@shared/components/themes/ThemeProvider';
import { LOCALES, localeLabels, type Locale } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import flagAzUrl from '@shared/assets/images/flag-az.svg';
import flagRuUrl from '@shared/assets/images/flag-ru.svg';
import flagUsUrl from '@shared/assets/images/flag-us.svg';
import { Button } from '@shared/components/ui/Button';
import { Icons } from '@shared/components/Icons';
import type { LoginWaveScene } from '@features/platform/auth/utils/createLoginWaveScene';
import styles from './loginExperience.module.css';

const localeFlags: Record<Locale, string> = {
  az: flagAzUrl,
  en: flagUsUrl,
  ru: flagRuUrl
};

export function LoginExperience({ children }: { children: ReactNode }) {
  const { locale, setLocale, t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const rootRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<LoginWaveScene | null>(null);
  const pausedRef = useRef(false);
  const syncRef = useRef<(() => void) | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const host = sceneRef.current;
    if (!root || !host) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    const sceneState = {
      disposed: false, started: false, eligible: false, inView: true, typing: false,
      idleId: undefined as number | undefined, timerId: undefined as number | undefined,
      activationTimerId: undefined as number | undefined, pointerFrame: 0,
      bounds: root.getBoundingClientRect(), boundsScrollX: window.scrollX,
      boundsScrollY: window.scrollY, pointerX: 0, pointerY: 0
    };

    function shouldPause() {
      return pausedRef.current || motion.matches || document.hidden || !sceneState.inView || sceneState.typing;
    }

    async function loadScene() {
      if (sceneState.disposed || sceneState.started || !finePointer.matches || connection?.saveData || shouldPause()) {
        return;
      }
      sceneState.started = true;
      try {
        const { createLoginWaveScene } = await import('@features/platform/auth/utils/createLoginWaveScene');
        if (sceneState.disposed) return;
        controllerRef.current = createLoginWaveScene(host!);
        controllerRef.current.setPaused(shouldPause());
      } catch {
        // The static artwork is already visible; a GPU is optional for signing in.
        host!.dataset.ready = 'false';
      }
    }

    function sync() {
      if (sceneState.eligible && !controllerRef.current && !sceneState.started) {
        if (typeof window.requestIdleCallback === 'function') {
          if (sceneState.idleId !== undefined) window.cancelIdleCallback(sceneState.idleId);
          sceneState.idleId = window.requestIdleCallback(() => void loadScene(), { timeout: 3000 });
        } else {
          if (sceneState.timerId !== undefined) window.clearTimeout(sceneState.timerId);
          sceneState.timerId = window.setTimeout(() => void loadScene(), 500);
        }
      }
      controllerRef.current?.setPaused(shouldPause());
      if (shouldPause()) {
        cancelAnimationFrame(sceneState.pointerFrame);
        sceneState.pointerFrame = 0;
      }
    }

    function move(event: PointerEvent) {
      if (!finePointer.matches || shouldPause() || event.isPrimary === false) return;
      sceneState.pointerX = event.clientX + window.scrollX - sceneState.boundsScrollX - sceneState.bounds.left;
      sceneState.pointerY = event.clientY + window.scrollY - sceneState.boundsScrollY - sceneState.bounds.top;
      if (sceneState.pointerFrame) return;
      sceneState.pointerFrame = requestAnimationFrame(() => {
        sceneState.pointerFrame = 0;
        if (sceneState.disposed || shouldPause()) return;
        controllerRef.current?.setPointer(
          Math.max(-1, Math.min(1, (sceneState.pointerX / sceneState.bounds.width) * 2 - 1)),
          Math.max(-1, Math.min(1, (sceneState.pointerY / sceneState.bounds.height) * 2 - 1))
        );
      });
    }

    function leave() {
      cancelAnimationFrame(sceneState.pointerFrame);
      sceneState.pointerFrame = 0;
      controllerRef.current?.setPointer(0, 0);
    }

    function focus(event: FocusEvent) {
      sceneState.typing = event.type === 'focusin' && event.target instanceof HTMLInputElement;
      sync();
    }

    const resize = new ResizeObserver(() => {
      sceneState.bounds = root.getBoundingClientRect();
      sceneState.boundsScrollX = window.scrollX;
      sceneState.boundsScrollY = window.scrollY;
    });
    resize.observe(root);
    const observer = new IntersectionObserver(([entry]) => {
      sceneState.inView = entry.isIntersecting;
      sync();
    });
    observer.observe(host);
    root.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('pointerleave', leave, { passive: true });
    root.addEventListener('focusin', focus);
    root.addEventListener('focusout', focus);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    syncRef.current = sync;

    function enableScene() {
      sceneState.activationTimerId = window.setTimeout(() => {
        sceneState.eligible = true;
        sync();
      }, 2000);
    }

    if (document.readyState === 'complete') enableScene();
    else window.addEventListener('load', enableScene, { once: true });

    return () => {
      sceneState.disposed = true;
      window.removeEventListener('load', enableScene);
      if (sceneState.idleId !== undefined) window.cancelIdleCallback(sceneState.idleId);
      if (sceneState.timerId !== undefined) window.clearTimeout(sceneState.timerId);
      if (sceneState.activationTimerId !== undefined) window.clearTimeout(sceneState.activationTimerId);
      cancelAnimationFrame(sceneState.pointerFrame);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('focusin', focus);
      root.removeEventListener('focusout', focus);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      resize.disconnect();
      observer.disconnect();
      controllerRef.current?.dispose();
      controllerRef.current = null;
      syncRef.current = null;
    };
  }, []);

  function toggleMotion() {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    syncRef.current?.();
  }

  return (
    <main ref={rootRef} className={styles.page} data-paused={paused}>
      <aside className={styles.hero} aria-label='MIB POS'>
        <div className={styles.heroAmbient} aria-hidden='true' />
        <div className={styles.artwork} aria-hidden='true'>
          <div className={styles.staticWave} />
          <span className={styles.wordmarkFallback}>
            <Icons.desktop className={styles.fallbackComputer} strokeWidth={1.2} />
            <span className={styles.fallbackLetters}>
              <strong>MIB</strong>
              <strong>POS</strong>
            </span>
          </span>
          <div ref={sceneRef} className={styles.waveCanvas} />
          <div className={styles.artworkFade} />
        </div>
        <div className={styles.heroBottom}>
          <Button
            variant='ghost'
            size='icon'
            className={styles.motionButton}
            onClick={toggleMotion}
            aria-pressed={paused}
            aria-label={t(paused ? 'auth.motionResume' : 'auth.motionPause')}
            title={t(paused ? 'auth.motionResume' : 'auth.motionPause')}
          >
            {paused ? <Icons.play /> : <Icons.pause />}
          </Button>
        </div>
      </aside>
      <div className={styles.formSide}>
        <div className={styles.preferences}>
          <div className={styles.languageControl}>
            <img
              src={localeFlags[locale]}
              alt=''
              width={24}
              height={16}
              className={styles.languageFlag}
            />
            <Icons.chevronDown className={styles.languageChevron} aria-hidden='true' />
            <select
              className={styles.languageSelect}
              value={locale}
              onChange={(event) => void setLocale(event.target.value as Locale)}
              aria-label={`${t('common.language')}: ${localeLabels[locale]}`}
            >
              {LOCALES.map((item) => (
                <option key={item} value={item}>
                  {localeLabels[item]}
                </option>
              ))}
            </select>
          </div>
          <Button
            variant='ghost'
            size='icon'
            className={styles.themeButton}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label={t('theme.toggle')}
            title={t('theme.toggle')}
          >
            <Icons.brightness aria-hidden='true' />
          </Button>
        </div>
        {children}
      </div>
    </main>
  );
}
