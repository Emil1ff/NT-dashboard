'use client';

import { useSyncExternalStore } from 'react';

export type NavigationLayout = 'tabs' | 'sidebar';

const STORAGE_KEY = 'navigation-layout';
const CHANGE_EVENT = 'navigation-layout-change';
let fallbackLayout: NavigationLayout = 'tabs';

function getSnapshot(): NavigationLayout {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'sidebar' ? 'sidebar' : 'tabs';
  } catch {
    return fallbackLayout;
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

export function useNavigationLayoutPreference(): NavigationLayout {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'tabs');
}

export function setNavigationLayoutPreference(layout: NavigationLayout): void {
  fallbackLayout = layout;
  try {
    window.localStorage.setItem(STORAGE_KEY, layout);
  } catch {
    // Keep the choice active for this tab when storage is unavailable.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
