import type { Config } from 'tailwindcss';

/**
 * ADSIGN brand theme: white surfaces on a light gray canvas, ADSIGN primary blue (#0064AE)
 * with supporting bright blue (#0077BF), ADSIGN red (#DC290C) and red-orange (#E4471F)
 * accents; text uses the client's red #C11001 and blue #2950A7 (see `textPalette`)
 * accents, and charcoal (#171C24, the "night" scale) for hero sections, sidebars, the
 * footer and the video player.
 *
 * The `indigo`/`blue` scales carry the ADSIGN blues, `violet`/`purple`/`pink` carry the
 * ADSIGN reds and `sky`/`cyan` the bright blue, so existing class names pick up the brand.
 *
 * The UI was originally written against a dark palette, so the light-mode colour scales
 * below keep that "dark-theme" naming but carry light values:
 *   - 950/900/850/800 shades (used as surfaces, tints and borders) are light.
 *   - 400/300/200/100 shades (used as foreground text) are dark and readable.
 *   - 500/600/700 shades stay solid brand colours for buttons and fills.
 * Use the `night` scale (a true dark scale) for genuinely dark surfaces.
 */
const indigo = {
  50: '#F0F7FC',
  100: '#DCEEF9',
  200: '#003F70',
  300: '#00508C',
  400: '#0064AE',
  500: '#0077BF',
  600: '#0064AE',
  700: '#00528F',
  800: '#B9DBF1',
  900: '#DCEEF9',
  950: '#F0F7FC',
};
const indigoText = {
  50: '#F1F4FB',
  100: '#E2E8F6',
  200: '#182F63',
  300: '#1F3D80',
  400: '#2950A7',
  500: '#3462C8',
  600: '#2950A7',
  700: '#213F86',
  800: '#C3CFEA',
  900: '#E2E8F6',
  950: '#F1F4FB',
};

const violet = {
  50: '#FFF2EE',
  100: '#FFE1D9',
  200: '#8A1A07',
  300: '#B02009',
  400: '#DC290C',
  500: '#E4471F',
  600: '#DC290C',
  700: '#B8220A',
  800: '#FBC4B5',
  900: '#FFE1D9',
  950: '#FFF2EE',
};
const violetText = {
  50: '#FEF1F0',
  100: '#FCE0DD',
  200: '#6B0800',
  300: '#940C01',
  400: '#C11001',
  500: '#D62A14',
  600: '#C11001',
  700: '#9C0D01',
  800: '#F5BDB6',
  900: '#FCE0DD',
  950: '#FEF1F0',
};

const sky = {
  50: '#EEF8FD',
  100: '#D6EEFA',
  200: '#004A75',
  300: '#005F94',
  400: '#0077BF',
  500: '#1A8FD6',
  600: '#0077BF',
  700: '#00629E',
  800: '#B3DDF3',
  900: '#D6EEFA',
  950: '#EEF8FD',
};
const skyText = {
  50: '#EFF4FD',
  100: '#DCE6FA',
  200: '#1A3B80',
  300: '#2249A0',
  400: '#3462C8',
  500: '#4F7BD9',
  600: '#3462C8',
  700: '#2A52AC',
  800: '#BFD0F2',
  900: '#DCE6FA',
  950: '#EFF4FD',
};

/** A true dark scale for dark surfaces (hero, sidebar, footer, video player). */
const night = {
  DEFAULT: '#171C24',
  50: '#F5F7FA',
  100: '#F1F4F8',
  200: '#E2E8F0',
  300: '#CBD5E1',
  400: '#94A3B8',
  500: '#64748B',
  600: '#4A5363',
  700: '#343C4B',
  800: '#222936',
  900: '#171C24',
  950: '#10141A',
};

const amber = {
  50: '#fffbeb',
  100: '#fef3c7',
  200: '#92400e',
  300: '#b45309',
  400: '#d97706',
  500: '#f59e0b',
  600: '#d97706',
  700: '#b45309',
  800: '#fde68a',
  900: '#fef3c7',
  950: '#fffbeb',
};

/** Text colours: the client's red and blue (and their scales) for every brand-coloured text class. */
const textPalette = {
  adblue: '#2950A7',
  adred: '#C11001',
  brand: { DEFAULT: '#2950A7', dark: '#213F86', bright: '#3462C8', red: '#C11001', orange: '#D62A14', ...indigoText },
  primary: { DEFAULT: '#2950A7', foreground: '#ffffff', ...indigoText },
  rust: { DEFAULT: '#2950A7', ...indigoText },
  pink: { DEFAULT: '#C11001', ...violetText },
  blue: indigoText,
  indigo: indigoText,
  violet: violetText,
  purple: violetText,
  sky: skyText,
  cyan: skyText,
  accent: { blue: '#2950A7', purple: '#C11001', cyan: '#3462C8' },
};

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/providers/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        // Main heading/body ink colour
        ink: '#171C24',
        // Client palette (exact values from the style guide)
        adblue: '#0064AE',
        adred: '#DC290C',
        grey1: '#F2F1EF',
        grey2: '#F8FAFC',
        grey3: '#D5D5D5',
        night,
        brand: { DEFAULT: '#0064AE', dark: '#00528F', bright: '#0077BF', red: '#DC290C', orange: '#E4471F', ...indigo },
        primary: { DEFAULT: '#0064AE', foreground: '#ffffff', ...indigo },
        // Earlier theme token names, mapped onto the academy palette
        cream: { DEFAULT: '#F5F7FA', 50: '#FFFFFF', 100: '#F0F7FC', 200: '#E2E8F0' },
        plum: { ...night, DEFAULT: '#171C24', 500: '#222936' },
        rust: { DEFAULT: '#0064AE', ...indigo },
        peach: { DEFAULT: '#f59e0b', ...amber },
        coral: { DEFAULT: '#f59e0b', ...amber },
        pink: { DEFAULT: '#DC290C', ...violet },
        surface: {
          dark: '#F5F7FA',
          card: '#ffffff',
          cardHover: '#f1f5f9',
          border: '#e2e8f0',
          borderLight: '#cbd5e1',
        },
        // Neutral scale (inverted: high numbers are light surfaces, low numbers are dark ink)
        slate: {
          50: '#171C24',
          100: '#171C24',
          200: '#1e293b',
          300: '#334155',
          400: '#475569',
          500: '#64748b',
          600: '#94a3b8',
          700: '#cbd5e1',
          800: '#e2e8f0',
          850: '#f1f5f9',
          900: '#ffffff',
          950: '#F5F7FA',
        },
        blue: indigo,
        indigo,
        violet,
        purple: violet,
        sky,
        cyan: sky,
        amber,
        emerald: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#065f46',
          300: '#047857',
          400: '#059669',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#a7f3d0',
          900: '#d1fae5',
          950: '#ecfdf5',
        },
        rose: {
          50: '#fff1f2',
          100: '#ffe4e6',
          200: '#9f1239',
          300: '#be123c',
          400: '#e11d48',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
          800: '#fecdd3',
          900: '#ffe4e6',
          950: '#fff1f2',
        },
        accent: {
          blue: '#0064AE',
          emerald: '#059669',
          amber: '#d97706',
          purple: '#DC290C',
          rose: '#e11d48',
          cyan: '#0077BF',
        },
      },
      // Client: the theme (buttons, fills, borders, backgrounds) keeps the earlier ADSIGN red and blue,
      // while all TEXT uses the client's red #C11001 and blue #2950A7. Tailwind's text-* and decoration-*
      // utilities read these instead of `colors`, so e.g. bg-adred is #DC290C but text-adred is #C11001.
      textColor: textPalette,
      textDecorationColor: textPalette,
      borderRadius: {
        lg: '0.625rem',
        md: '0.5rem',
        sm: '0.375rem',
        xl: '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      fontFamily: {
        // Client type system: Montserrat body, Bricolage Grotesque headings, Roboto buttons/links
        sans: ['"Montserrat Variable"', 'Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', '"Montserrat Variable"', 'Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        button: ['Roboto', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Labels previously used a monospace "terminal" look; the theme keeps them friendly
        mono: ['"Montserrat Variable"', 'Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        code: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        soft: '0 12px 32px -12px rgba(0, 100, 174, 0.35)',
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.12)',
        lift: '0 20px 40px -18px rgba(15, 23, 42, 0.28)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'gradient-pan': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.5s ease-out both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-left': 'slide-in-left 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 1.4s linear infinite',
        'gradient-pan': 'gradient-pan 8s ease infinite',
        marquee: 'marquee 40s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
