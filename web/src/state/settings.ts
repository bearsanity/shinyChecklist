import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { NameLang } from '@shiny/shared';
import type { UiLang } from '../i18n';

export type Theme = 'system' | 'light' | 'dark';

export interface SettingsState {
  uiLang: UiLang;
  nameLang: NameLang;
  tileSize: number;
  showName: boolean;
  showSuffix: boolean;
  theme: Theme;
  set: (patch: Partial<Omit<SettingsState, 'set'>>) => void;
}

function guessLang(): { ui: UiLang; name: NameLang } {
  const l = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase();
  if (l.startsWith('zh')) return { ui: 'zh', name: 'zh' };
  if (l.startsWith('ja')) return { ui: 'ja', name: 'ja' };
  const name = (['ko', 'fr', 'de', 'es', 'it'] as const).find((x) => l.startsWith(x)) ?? 'en';
  return { ui: 'en', name };
}

const guessed = guessLang();

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      uiLang: guessed.ui,
      nameLang: guessed.name,
      tileSize: 96,
      showName: true,
      showSuffix: true,
      theme: 'system',
      set: (patch) => set(patch),
    }),
    { name: 'shiny.settings', version: 1 },
  ),
);
