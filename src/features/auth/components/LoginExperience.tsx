'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { LanguageSwitcher } from '@core/layout/LanguageSwitcher';
import { ThemeModeToggle } from '@shared/components/themes/ThemeModeToggle';
import { Button } from '@shared/components/ui/Button';
import { Icons } from '@shared/components/Icons';
import type { LoginWaveScene } from '@features/auth/utils/createLoginWaveScene';
import styles from './loginExperience.module.css';

export function LoginExperience({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<LoginWaveScene | null>(null);
  const pausedRef = useRef(false);
  const syncRef = useRef<(() => void) | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const host = sceneRef.current;
    const glow = glowRef.current;
    if (!root || !host || !glow) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    let disposed = false;
    let loading = false;
    let inView = true;
    let typing = false;
    let idleId: number | undefined;
    let timerId: number | undefined;
    let pointerFrame = 0;
    let bounds = root.getBoundingClientRect();
    let boundsScrollX = window.scrollX;
    let boundsScrollY = window.scrollY;
    let pointerX = 0;
    let pointerY = 0;

    function shouldPause() {
      return pausedRef.current || motion.matches || document.hidden || !inView || typing;
    }

    async function loadScene() {
      if (disposed || loading || connection?.saveData || shouldPause()) return;
      loading = true;
      try {
        const { createLoginWaveScene } = await import('@features/auth/utils/createLoginWaveScene');
        if (disposed) return;
        controllerRef.current = createLoginWaveScene(host!);
        controllerRef.current.setPaused(shouldPause());
      } catch {
        // The static artwork is already visible; a GPU is optional for signing in.
        host!.dataset.ready = 'false';
      }
    }

    function sync() {
      if (!controllerRef.current && !loading) {
        if (typeof window.requestIdleCallback === 'function') {
          if (idleId !== undefined) window.cancelIdleCallback(idleId);
          idleId = window.requestIdleCallback(() => void loadScene(), { timeout: 1200 });
        } else {
          if (timerId !== undefined) window.clearTimeout(timerId);
          timerId = window.setTimeout(() => void loadScene(), 200);
        }
      }
      controllerRef.current?.setPaused(shouldPause());
      if (shouldPause()) {
        cancelAnimationFrame(pointerFrame);
        pointerFrame = 0;
        root!.dataset.pointerActive = 'false';
      }
    }

    function move(event: PointerEvent) {
      if (!finePointer.matches || shouldPause() || event.isPrimary === false) return;
      pointerX = event.clientX + window.scrollX - boundsScrollX - bounds.left;
      pointerY = event.clientY + window.scrollY - boundsScrollY - bounds.top;
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        if (disposed || shouldPause()) return;
        glow!.style.transform = `translate3d(${pointerX - 240}px, ${pointerY - 240}px, 0)`;
        root!.dataset.pointerActive = 'true';
        controllerRef.current?.setPointer(
          Math.max(-1, Math.min(1, (pointerX / bounds.width) * 2 - 1)),
          Math.max(-1, Math.min(1, (pointerY / bounds.height) * 2 - 1))
        );
      });
    }

    function leave() {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      root!.dataset.pointerActive = 'false';
      controllerRef.current?.setPointer(0, 0);
    }

    function focus(event: FocusEvent) {
      typing = event.type === 'focusin' && event.target instanceof HTMLInputElement;
      sync();
    }

    const resize = new ResizeObserver(() => {
      bounds = root.getBoundingClientRect();
      boundsScrollX = window.scrollX;
      boundsScrollY = window.scrollY;
    });
    resize.observe(root);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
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
    sync();

    return () => {
      disposed = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
      cancelAnimationFrame(pointerFrame);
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
      <div ref={glowRef} className={styles.cursorGlow} aria-hidden='true' />
      <aside className={styles.hero} aria-label='NT Dashboard'>
        <div className={styles.heroAmbient} aria-hidden='true' />
        <div className={styles.brand}>
          <span className={styles.brandMark}>
            <Icons.inventory strokeWidth={1.6} />
          </span>
          <span>
            NT<span className={styles.brandLight}> Dashboard</span>
          </span>
        </div>
        {/* <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span />
            {t('auth.eyebrow')}
          </p>
          <h2 id='login-hero-title'>{t('auth.heroTitle')}</h2>
          <p className={styles.heroDescription}>{t('auth.heroDescription')}</p>
        </div> */}
        <div className={styles.artwork} aria-hidden='true'>
          <div className={styles.staticWave} />
          <div ref={sceneRef} className={styles.waveCanvas} />
          <div className={styles.artworkFade} />
        </div>
        <div className={styles.heroBottom}>
          <span>{t('auth.heroFooter')}</span>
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
          <LanguageSwitcher />
          <ThemeModeToggle />
        </div>
        {children}
        <div className={styles.formFooter}>
          <span>NT Dashboard</span>
          <span>© NT</span>
        </div>
      </div>
    </main>
  );
}
