'use client';

import { useSyncExternalStore } from 'react';

export const DEFAULT_SIDEBAR_WIDTH = 256;
export const MIN_SIDEBAR_WIDTH = 208;
export const MAX_SIDEBAR_WIDTH = 420;

const STORAGE_KEY = 'sidebar-width';
const CHANGE_EVENT = 'sidebar-width-change';
let fallbackWidth = DEFAULT_SIDEBAR_WIDTH;
let hasReadStoredWidth = false;

export function clampSidebarWidth(width: number): number {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
}

function readStoredWidth(): number {
  try {
    const storedWidth = Number(window.localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(storedWidth) && storedWidth > 0
      ? clampSidebarWidth(storedWidth)
      : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return fallbackWidth;
  }
}

function getSnapshot(): number {
  if (!hasReadStoredWidth) {
    fallbackWidth = readStoredWidth();
    hasReadStoredWidth = true;
  }

  return fallbackWidth;
}

function subscribe(onChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    fallbackWidth = readStoredWidth();
    hasReadStoredWidth = true;
    onChange();
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useSidebarWidthPreference(): number {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_SIDEBAR_WIDTH);
}

export function setSidebarWidthPreference(width: number, persist = true): void {
  const nextWidth = clampSidebarWidth(width);
  fallbackWidth = nextWidth;
  hasReadStoredWidth = true;

  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(nextWidth));
    } catch {
      // Keep the choice active for this tab when storage is unavailable.
    }
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}
