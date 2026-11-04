'use client';

import { useEffect, useRef } from 'react';
import { useCursorGlowPreference } from '@shared/lib/cursorGlowPreference';
import styles from './cursorGlow.module.css';

export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  const enabled = useCursorGlowPreference();

  useEffect(() => {
    if (!enabled) return;
    const glow = glowRef.current;
    if (!glow) return;

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { frame: 0, x: 0, y: 0 };

    function hide() {
      cancelAnimationFrame(pointer.frame);
      pointer.frame = 0;
      glow!.dataset.active = 'false';
    }

    function syncVisibility() {
      if (!finePointer.matches || reducedMotion.matches || document.hidden) hide();
    }

    function move(event: PointerEvent) {
      if (
        event.isPrimary === false ||
        !finePointer.matches ||
        reducedMotion.matches ||
        document.hidden
      ) {
        return;
      }

      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (pointer.frame) return;

      pointer.frame = requestAnimationFrame(() => {
        pointer.frame = 0;
        glow!.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
        glow!.dataset.active = 'true';
      });
    }

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', hide);
    document.documentElement.addEventListener('pointerleave', hide, { passive: true });
    document.addEventListener('visibilitychange', syncVisibility);
    finePointer.addEventListener('change', syncVisibility);
    reducedMotion.addEventListener('change', syncVisibility);

    return () => {
      cancelAnimationFrame(pointer.frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', hide);
      document.documentElement.removeEventListener('pointerleave', hide);
      document.removeEventListener('visibilitychange', syncVisibility);
      finePointer.removeEventListener('change', syncVisibility);
      reducedMotion.removeEventListener('change', syncVisibility);
    };
  }, [enabled]);

  return enabled ? (
    <div ref={glowRef} className={styles.glow} data-active='false' aria-hidden='true' />
  ) : null;
}
