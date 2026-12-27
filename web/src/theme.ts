import { createSystem, defaultConfig, defineConfig, type SystemStyleObject } from '@chakra-ui/react';
import type { Status } from '@shiny/shared';

const color = (light: string, dark: string) => ({ value: { _light: light, _dark: dark } });

const config = defineConfig({
  globalCss: {
    html: { colorPalette: 'brand', colorScheme: 'light' },
    'html.dark': { colorScheme: 'dark' },
    '*, *::before, *::after': {
      '@media (prefers-reduced-motion: reduce)': { transition: 'none !important', animation: 'none !important' },
    },
  },
  theme: {
    // sm: larger than a phone. lg: the filter panel sits beside the grid (App opens it by default there).
    breakpoints: { sm: '35.0625rem', lg: '60.0625rem' },
    tokens: {
      fonts: {
        body: { value: "system-ui, -apple-system, 'Segoe UI', 'Noto Sans', sans-serif" },
        heading: { value: "system-ui, -apple-system, 'Segoe UI', 'Noto Sans', sans-serif" },
      },
      radii: { panel: { value: '10px' } },
      colors: { gold: { value: '#ffd43b' }, clover: { value: '#51cf66' } },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: color('#f6f7fb', '#12141b'),
          panel: color('#ffffff', '#1b1f29'),
          subtle: color('#eef0f6', '#252a36'),
          muted: color('#eef0f6', '#252a36'),
        },
        fg: { DEFAULT: color('#1d2433', '#e6e9f0'), muted: color('#5d6679', '#9aa3b5') },
        border: { DEFAULT: color('#d6dae4', '#343a48') },
        brand: {
          solid: color('#3b5bdb', '#748ffc'),
          contrast: color('#ffffff', '#0f1220'),
          fg: color('#3b5bdb', '#748ffc'),
          subtle: color('#dbe4ff', '#2b3563'),
          muted: color('#bac8ff', '#364379'),
          emphasized: color('#91a7ff', '#4c5fa8'),
          border: color('#91a7ff', '#4c5fa8'),
          focusRing: { value: '#f08c00' },
        },
        header: { from: color('#1d2433', '#0b0d12'), to: color('#3d2f5c', '#2a2040') },
        tile: {
          none: color('#e3e6ee', '#262b37'),
          caught: color('#7fce8b', '#2f7a43'),
          lucky: color('#f0c93a', '#8f7410'),
          stripe: color('#ffffff66', '#ffffff22'),
        },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);

/**
 * One shiny in the grid, styled as a single element: hundreds are mounted while scrolling, so the parts are
 * plain spans and the three variants are resolved once here. The image offsets (--w, --t, --l) come from the
 * CSV, see lib/tileStyle.
 */
const tile = system.cva({
  base: {
    position: 'relative',
    flex: 'none',
    boxSize: 'var(--tile)',
    borderRadius: 'panel',
    overflow: 'hidden',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'transform 0.08s ease, background-color 0.15s',
    focusVisibleRing: 'outside',
    _disabled: { cursor: 'progress', opacity: 0.5 },
    _hover: { '&:not(:disabled)': { transform: 'translateY(-1px)' }, '& [data-part=dex]': { opacity: 0.7 } },
    _focusVisible: { '& [data-part=dex]': { opacity: 0.7 } },
    _active: { '&:not(:disabled)': { transform: 'scale(0.97)' } },
    '& [data-part=image]': {
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      borderRadius: 'inherit',
      '& img': {
        position: 'absolute',
        top: 'var(--t, -30%)',
        left: 'var(--l, -5%)',
        width: 'var(--w, 140%)',
        height: 'auto',
        aspectRatio: '1',
        maxWidth: 'none',
        transition: 'filter 0.15s, opacity 0.15s',
      },
    },
    '& [data-part=fallback]': {
      display: 'grid',
      placeContent: 'center',
      height: 'full',
      padding: '1',
      fontSize: '9px',
      color: 'fg.muted',
      wordBreak: 'break-all',
      textAlign: 'center',
    },
    '& [data-part=caption]': {
      position: 'absolute',
      zIndex: 2,
      insetX: '4px',
      top: '3px',
      display: 'flex',
      flexDirection: 'column',
      pointerEvents: 'none',
      fontSize: { base: '9px', sm: '10px' },
      lineHeight: 1.15,
    },
    '& [data-part=name]': { fontWeight: 'semibold', opacity: 0.75, truncate: true },
    '& [data-part=suffix]': { whiteSpace: 'pre-line', opacity: 0.75 },
    '& [data-part=dex]': {
      position: 'absolute',
      zIndex: 2,
      right: '4px',
      bottom: '3px',
      fontSize: { base: '9px', sm: '10px' },
      lineHeight: 1.15,
      opacity: 0,
      transition: 'opacity 0.15s',
    },
    '& [data-part=badge]': {
      position: 'absolute',
      zIndex: 2,
      left: '4px',
      bottom: '3px',
      fontSize: '12px',
      lineHeight: 1,
      opacity: 0.9,
    },
  },
  variants: {
    status: {
      none: { bg: 'tile.none', '& img': { filter: 'grayscale(0.7)', opacity: 0.55 } },
      caught: { bg: 'tile.caught' },
      lucky: {
        bg: 'tile.lucky',
        backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 8px, {colors.tile.stripe} 8px 10px)',
      },
    },
  },
});

export const tileStyles: Record<Status, SystemStyleObject> = {
  0: tile({ status: 'none' }),
  2: tile({ status: 'caught' }),
  3: tile({ status: 'lucky' }),
};
