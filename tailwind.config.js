/** @type {import('tailwindcss').Config} */
const alpha = (channels) => `rgb(${channels} / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: 'var(--bg-page)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        canvas: 'var(--bg-canvas)',
        hairline: 'var(--border-hairline)',
        strongline: 'var(--border-strong)',
        ink: {
          primary: alpha('241 245 249'),
          secondary: alpha('166 180 204'),
          muted: alpha('108 125 155'),
        },
        signal: {
          blue: alpha('56 189 248'),
          amber: alpha('245 158 11'),
          emerald: alpha('52 211 153'),
          crimson: alpha('251 113 133'),
          indigo: alpha('167 139 250'),
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      maxWidth: {
        stage: '960px',
      },
      transitionTimingFunction: {
        soft: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};