import type { CSSProperties } from 'react';

/**
 * The CSV `style` column carries per-image offsets as CSS custom properties, e.g. "--w: 115%; --t: -10%".
 * Only --w/--t/--l with plain length/percent values are accepted; anything else is ignored.
 */
const ALLOWED = new Set(['--w', '--t', '--l']);
const VALUE = /^-?\d+(\.\d+)?(%|px)?$/;

export function parseTileStyle(style: string | null | undefined): CSSProperties {
  const out: Record<string, string> = {};
  if (!style) return out;
  for (const decl of style.split(';')) {
    const idx = decl.indexOf(':');
    if (idx < 0) continue;
    const prop = decl.slice(0, idx).trim();
    const value = decl.slice(idx + 1).trim();
    if (ALLOWED.has(prop) && VALUE.test(value)) out[prop] = value;
  }
  return out as CSSProperties;
}
