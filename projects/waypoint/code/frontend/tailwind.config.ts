import type { Config } from 'tailwindcss';

// Colors, radii and fonts all resolve to CSS custom properties defined in
// src/styles/tokens.css. That file is the single place a future re-skin
// (e.g. a "liquid glass" theme) needs to touch -- components below only ever
// reference these Tailwind tokens, never a raw hex value.
/**
 * A colour that comes from a CSS variable but still accepts Tailwind's opacity
 * modifier (`bg-fg/25`, `border-danger/40`, `hover:border-fg/50`).
 *
 * Tailwind cannot add an alpha channel to `var(--color-x)` on its own, so a plain
 * `fg: 'var(--color-fg)'` silently generates NO css for `bg-fg/25`. That left the
 * activity grid unlit, the mobile bottom bar transparent and several hover and
 * danger borders missing. `color-mix` does the same job in the browser and keeps the
 * light/dark tokens as the single source of truth.
 */
const token = (name: string) =>
  // Tailwind accepts a function here at runtime; its `colors` type only lists strings, hence the cast.
  (({ opacityValue }: { opacityValue?: string }) => {
    // No modifier: Tailwind passes undefined, or its own `var(--tw-*-opacity)` helper. Keep the plain
    // variable so ordinary colours never depend on `color-mix` support.
    if (opacityValue === undefined || opacityValue === '1' || opacityValue.startsWith('var(--tw-')) return `var(--color-${name})`;
    const numeric = Number(opacityValue);
    const percent = Number.isNaN(numeric) ? `calc(${opacityValue} * 100%)` : `${Math.round(numeric * 1000) / 10}%`;
    return `color-mix(in srgb, var(--color-${name}) ${percent}, transparent)`;
  }) as unknown as string;

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        fg: token('fg'),
        muted: token('muted'),
        'muted-fg': token('muted-fg'),
        border: token('border'),
        accent: token('accent'),
        signal: token('signal'),
        'accent-fg': token('accent-fg'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        info: token('info'),
      },
      // The type scale. Sizes only (no line-height) so they are drop-in replacements for the
      // arbitrary `text-[11px]` values that were scattered through the app.
      fontSize: {
        micro: '10px',
        label: '11px',
        caption: '12px',
        small: '13px',
        title: '34px',
      },
      maxWidth: {
        page: '46rem',
        'page-wide': '84rem',
        'page-full': '110rem',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        lift: 'var(--shadow-lift)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'rise-in': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'pop-in': { from: { opacity: '0', transform: 'scale(0.96)' }, to: { opacity: '1', transform: 'scale(1)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out both',
        'rise-in': 'rise-in 280ms cubic-bezier(0.2, 0.7, 0.2, 1) both',
        'pop-in': 'pop-in 180ms ease-out both',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        serif: ['var(--font-serif)'],
        mono: ['var(--font-mono)'],
        display: ['var(--font-display)'],
      },
    },
  },
  plugins: [],
};

export default config;
