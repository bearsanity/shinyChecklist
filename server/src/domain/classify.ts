import { genOfDex, type Region } from '@shiny/shared';

/**
 * Classification of one shiny row, derived only from its pid and the CSV `tag` column.
 *
 * pid grammar (PokeMiners asset names, as used by the original app):
 *   pm<dex>[.f<FORM>][.c<COSTUME>][.g2]
 * e.g. pm25, pm6.fMEGA_X, pm710.fSMALL.cFALL_2022, pm202.cJAN_2020_NOEVOLVE.g2
 */
export interface Classification {
  dex: number;
  gen: number | null;
  /** the `.f` token, e.g. "MEGA_X", or null */
  form: string | null;
  /** the `.c` token, e.g. "HOLIDAY_2016", or null */
  costume: string | null;
  isCostume: boolean;
  isMega: boolean;
  isPrimal: boolean;
  isShadow: boolean;
  isDynamax: boolean;
  isGigantamax: boolean;
  region: Region | null;
  isAlternateForm: boolean;
  isGenderVariant: boolean;
  isBaby: boolean;
  /** Reasons this row could not be placed with confidence. Empty = fully classified. */
  unplaced: string[];
}

const PID_RE = /^pm(\d+)((?:\.[fcg][A-Za-z0-9_]+)*)$/;

const REGION_RULES: Array<[RegExp, Region]> = [
  [/^ALOLAN?$/, 'alola'],
  [/^GALAR(IAN)?(_[A-Z_]+)?$/, 'galarian'], // GALARIAN, GALARIAN_STANDARD (Darmanitan), GALARIAN_ZEN
  [/^HISUI(AN)?(_[A-Z_]+)?$/, 'hisuian'],
  [/^PALDEAN?(_[A-Z_]+)?$/, 'paldean'], // PALDEA (Wooper), PALDEA_COMBAT/BLAZE/AQUA (Tauros)
];

/**
 * `.f` tokens that are the species' default look. Species with no plain `pmN` row in the CSV use one of
 * these as their canonical entry, so they are not "alternate" (hiding alternate forms keeps them).
 */
export const BASE_FORM_TOKENS: ReadonlySet<string> = new Set([
  'NORMAL', 'STANDARD', 'ALTERED', 'INCARNATE', 'LAND', 'ORDINARY', 'ARIA', 'SHIELD', 'HERO',
  'OVERCAST', 'WEST_SEA', 'SPRING', 'MEADOW', 'RED', 'NATURAL', 'AVERAGE', 'BAILE', 'MIDDAY',
  'AMPED', 'PHONY', 'MALE', 'FULL_BELLY', 'TWO', 'FAMILY_OF_THREE', 'BURMY_PLANT', 'WORMADAM_PLANT',
]);

/** `.f` tokens known to be alternate (non-default, non-costume) forms. */
export const KNOWN_ALTERNATE_TOKENS: ReadonlySet<string> = new Set([
  // size forms (Pumpkaboo / Gourgeist)
  'SMALL', 'LARGE', 'SUPER',
  // legendary / mythical formes
  'ORIGIN', 'THERIAN', 'SKY', 'WHITE', 'BLACK', 'RESOLUTE', 'PIROUETTE', 'ATTACK', 'DEFENSE', 'SPEED',
  'SHOCK', 'BURN', 'CHILL', 'DOUSE', 'DAWN_WINGS', 'DUSK_MANE', 'CROWNED_SWORD', 'CROWNED_SHIELD',
  'BLADE', 'UNBOUND', 'COMPLETE', 'TEN_PERCENT', 'ICE_RIDER', 'SHADOW_RIDER',
  // weather / season / location forms
  'SUNNY', 'RAINY', 'SNOWY', 'EAST_SEA', 'SUMMER', 'AUTUMN', 'WINTER', 'BURMY_SANDY', 'BURMY_TRASH',
  'WORMADAM_SANDY', 'WORMADAM_TRASH',
  // stripes, colours, patterns, trims
  'RED_STRIPED', 'BLUE_STRIPED', 'WHITE_STRIPED', 'ORANGE', 'YELLOW', 'BLUE',
  'ARCHIPELAGO', 'CONTINENTAL', 'ELEGANT', 'ICY_SNOW', 'GARDEN', 'HIGH_PLAINS', 'JUNGLE', 'MARINE',
  'MODERN', 'MONSOON', 'OCEAN', 'POLAR', 'RIVER', 'SANDSTORM', 'SAVANNA', 'SUN', 'TUNDRA', 'FANCY', 'POKEBALL',
  'DEBUTANTE', 'STAR', 'DANDY', 'KABUKI', 'MATRON', 'DIAMOND', 'PHARAOH', 'LA_REINE', 'HEART',
  // other alternate looks
  'PAU', 'POMPOM', 'SENSU', 'MIDNIGHT', 'DUSK', 'LOW_KEY', 'ANTIQUE', 'THREE', 'FAMILY_OF_FOUR',
  'HANGRY', 'ZERO',
]);

const ALTERNATE_PATTERNS: RegExp[] = [
  /^UNOWN_[A-Z_]+$/, // Unown letters, ! and ?
  /^\d{2}$/, // Spinda patterns 00..08
  /^(BURMY|WORMADAM)_[A-Z]+$/,
];

/** `.f` tokens that name an event outfit rather than a form (costumes that are not `.c`). */
const EVENT_TOKEN_PATTERNS: RegExp[] = [
  /(^|_)(19|20)\d{2}(_|$)/, // anything carrying a year: FALL_2019, GOTOUR_2024_A, WCS_2022, 2021 (New Year)
  /^(WCS|DIWALI|FASHION|SUMMER|WINTER|SPRING|FALL|HALLOWEEN|HOLIDAY|GOFEST|GOTOUR|COSTUME|FLYING|TSHIRT|ANNIVERSARY)_/,
  /^(KARIYUSHI|JEJU|HORIZONS|POP_STAR|ROCK_STAR|KURTA|COIN_[A-Z0-9]+)$/,
];

export function isEventToken(form: string): boolean {
  return EVENT_TOKEN_PATTERNS.some((re) => re.test(form));
}

const KNOWN_TAGS = new Set(['costume', 'baby', 'shadow', 'dynamax', 'gigantamax', 'mega']);

export function parseTags(tag: string | null | undefined): string[] {
  return (tag ?? '')
    .split(/[=,|]/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

function emptyClassification(dex: number): Classification {
  return {
    dex,
    gen: genOfDex(dex),
    form: null,
    costume: null,
    isCostume: false,
    isMega: false,
    isPrimal: false,
    isShadow: false,
    isDynamax: false,
    isGigantamax: false,
    region: null,
    isAlternateForm: false,
    isGenderVariant: false,
    isBaby: false,
    unplaced: [],
  };
}

/** Pure: same input, same output, no I/O. */
export function classify(pid: string, tag?: string | null): Classification {
  const m = PID_RE.exec(pid.trim());
  if (!m) {
    const c = emptyClassification(NaN);
    c.gen = null;
    c.unplaced.push(`unparseable pid "${pid}"`);
    return c;
  }
  const dex = Number(m[1]);
  const c = emptyClassification(dex);
  if (c.gen === null) c.unplaced.push(`dex ${dex} outside known generations`);

  const tags = parseTags(tag);
  for (const t of tags) if (!KNOWN_TAGS.has(t)) c.unplaced.push(`unknown tag "${t}"`);
  const tagged = (t: string) => tags.includes(t);

  const segments = m[2] ? m[2].slice(1).split('.') : [];
  for (const seg of segments) {
    const kind = seg[0];
    const value = seg.slice(1);
    if (kind === 'c') {
      if (c.costume) c.unplaced.push(`multiple costume segments`);
      c.costume = value;
      c.isCostume = true;
    } else if (kind === 'g') {
      if (value === '2') c.isGenderVariant = true;
      else c.unplaced.push(`unknown gender segment ".g${value}"`);
    } else if (kind === 'f') {
      if (c.form) c.unplaced.push(`multiple form segments`);
      c.form = value;
    }
  }

  if (c.form) classifyForm(c, c.form, tagged('costume'));

  // tag column overrides / additions
  if (tagged('costume')) c.isCostume = true;
  if (tagged('baby')) c.isBaby = true;
  if (tagged('shadow')) c.isShadow = true;
  if (tagged('dynamax')) c.isDynamax = true;
  if (tagged('gigantamax')) c.isGigantamax = true;
  if (tagged('mega')) c.isMega = true;

  return c;
}

function classifyForm(c: Classification, form: string, costumeTag: boolean): void {
  if (/^MEGA(_[XYZ])?$/.test(form)) {
    c.isMega = true;
    return;
  }
  if (form === 'PRIMAL') {
    c.isPrimal = true;
    return;
  }
  if (form === 'SHADOW') {
    c.isShadow = true;
    return;
  }
  if (form === 'DYNAMAX') {
    c.isDynamax = true;
    return;
  }
  if (form === 'GIGANTAMAX') {
    c.isGigantamax = true;
    return;
  }
  for (const [re, region] of REGION_RULES) {
    if (re.test(form)) {
      c.region = region;
      return;
    }
  }
  if (form === 'FEMALE') {
    // gender difference expressed as a form (Frillish, Pyroar, Meowstic, Indeedee, Oinkologne ...)
    c.isGenderVariant = true;
    return;
  }
  if (BASE_FORM_TOKENS.has(form)) return;
  if (KNOWN_ALTERNATE_TOKENS.has(form) || ALTERNATE_PATTERNS.some((re) => re.test(form))) {
    c.isAlternateForm = true;
    return;
  }
  if (costumeTag || isEventToken(form)) {
    c.isCostume = true;
    return;
  }
  // Fallback per definition: an unrecognised `.f` form is an alternate form, but flag it for review.
  c.isAlternateForm = true;
  c.unplaced.push(`unrecognised form token "${form}" (defaulted to alternate form)`);
}
