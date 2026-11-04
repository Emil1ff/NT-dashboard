'use client';

import { useEffect, useRef } from 'react';
import styles from './cursorGlow.module.css';

export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pointerFrame = 0;
    let pointerX = 0;
    let pointerY = 0;

    function hide() {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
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

      pointerX = event.clientX;
      pointerY = event.clientY;
      if (pointerFrame) return;

      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        glow!.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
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
      cancelAnimationFrame(pointerFrame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', hide);
      document.documentElement.removeEventListener('pointerleave', hide);
      document.removeEventListener('visibilitychange', syncVisibility);
      finePointer.removeEventListener('change', syncVisibility);
      reducedMotion.removeEventListener('change', syncVisibility);
    };
  }, []);

  return <div ref={glowRef} className={styles.glow} data-active='false' aria-hidden='true' />;
}
