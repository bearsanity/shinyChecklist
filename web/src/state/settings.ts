import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Checklist } from '@shiny/shared';

export type Theme = 'system' | 'light' | 'dark';

export interface SettingsState {
  tileSize: number;
  showName: boolean;
  showSuffix: boolean;
  theme: Theme;
  /** the checklist being viewed */
  checklist: Checklist;
  set: (patch: Partial<Omit<SettingsState, 'set'>>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      tileSize: 96,
      showName: true,
      showSuffix: true,
      theme: 'system',
      checklist: 'normal',
      set: (patch) => set(patch),
    }),
    {
      name: 'shiny.settings',
      version: 2,
      // v1 stored uiLang / nameLang; the app is English-only now, so drop them
      migrate: (persisted) => {
        const { uiLang: _ui, nameLang: _name, ...rest } = (persisted ?? {}) as Record<string, unknown>;
        return rest as unknown as SettingsState;
      },
    },
  ),
);
