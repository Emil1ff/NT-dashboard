'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'cursor-glow-enabled';
const CHANGE_EVENT = 'cursor-glow-preference-change';
let fallbackEnabled = true;

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'false';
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

export function useCursorGlowPreference(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}

export function setCursorGlowPreference(enabled: boolean): void {
  fallbackEnabled = enabled;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch {
    // Keep the choice active for this tab when storage is unavailable.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}
