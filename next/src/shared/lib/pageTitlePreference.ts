'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'show-page-titles';
const CHANGE_EVENT = 'page-title-preference-change';
let fallbackEnabled = false;

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return fallbackEnabled;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function usePageTitlePreference(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

export function setPageTitlePreference(enabled: boolean): void {
  fallbackEnabled = enabled;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch {
    // Keep the choice active for this tab when storage is unavailable.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
