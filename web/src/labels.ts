/** Display text for values that come from data or code. Fixed text lives in the components themselves. */
import type { Category, Checklist, Status, TriState } from '@shiny/shared';
import type { Theme } from './state/settings';

export const CHECKLIST_LABELS: Record<Checklist, string> = {
  normal: 'Normal',
  xxs: 'XXS',
  xxl: 'XXL',
};

export const STATUS_LABELS: Record<Status, string> = {
  0: 'Missing',
  2: 'Caught',
  3: 'Lucky',
};

export const CATEGORY_LABELS: Record<Category, string> = {
  legendary: 'Legendary',
  mythical: 'Mythical',
  ultrabeast: 'Ultra Beasts',
  costume: 'Costumes',
  dynamax: 'Dynamax',
  gigantamax: 'Gigantamax',
  alternate: 'Alternate forms',
  mega: 'Mega & Primal',
  shadow: 'Shadow',
  regional: 'All regional forms',
  alola: 'Alolan',
  galarian: 'Galarian',
  hisuian: 'Hisuian',
  paldean: 'Paldean',
  gender: 'Gender variants',
  baby: 'Babies',
};

export const TRI_STATE_LABELS: Record<TriState, string> = {
  show: 'Show',
  hide: 'Hide',
  only: 'Only',
};

export const THEME_LABELS: Record<Theme, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

export const GENERIC_ERROR = 'Something went wrong.';

/** Error codes from the auth API; anything else is shown as GENERIC_ERROR. */
export const AUTH_ERROR_LABELS: Partial<Record<string, string>> = {
  invalid_credentials: 'Wrong email or password.',
  email_taken: 'That email is already registered.',
  too_many_requests: 'Too many attempts, try again later.',
};
