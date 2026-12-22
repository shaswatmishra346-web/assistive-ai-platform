import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          primary: 'var(--bg-primary)',
          secondary: 'var(--bg-secondary)',
          tertiary: 'var(--bg-tertiary)',
          card: 'var(--bg-card)',
        },
        surface: {
          base: 'var(--bg-primary)',
          raised: 'var(--bg-secondary)',
          card: 'var(--bg-card)',
          hover: 'var(--bg-hover)',
          strong: 'var(--color-ink-inverse)',
          muted: 'var(--color-cobalt)',
        },
        cobalt: {
          DEFAULT: 'var(--color-cobalt)',
          hover: 'var(--color-cobalt-hover)',
          soft: 'var(--color-cobalt-soft)',
          ink: 'var(--color-cobalt-ink)',
        },
        signal: {
          DEFAULT: 'var(--color-signal)',
          hover: 'var(--color-signal-hover)',
          soft: 'var(--color-signal-soft)',
          ink: 'var(--color-signal-ink)',
        },
        accent: {
          DEFAULT: 'var(--color-cobalt)',
          hover: 'var(--color-cobalt-hover)',
          soft: 'var(--color-cobalt-soft)',
          ink: 'var(--color-cobalt-ink)',
        },
        text: {
          primary: 'var(--text-primary)',
          'on-dark': 'var(--color-cobalt-ink)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          default: 'var(--border-default)',
          strong: 'var(--border-strong)',
        },
        status: {
          success: 'var(--status-success)',
          'success-bg': 'var(--status-success-bg)',
          warning: 'var(--status-warning)',
          'warning-bg': 'var(--status-warning-bg)',
          danger: 'var(--status-danger)',
          'danger-bg': 'var(--status-danger-bg)',
          info: 'var(--color-cobalt)',
        },
        focus: 'var(--color-focus-ring)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-sans)'],
        primary: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        xs: '3px',
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '18px',
        full: '9999px',
      },
      boxShadow: {
        plate: '0 2px 6px -2px rgba(17, 19, 22, 0.08)',
        'plate-lg': '0 10px 24px -10px rgba(17, 19, 22, 0.16)',
        1: '0 1px 2px rgba(17, 19, 22, 0.06)',
        2: '0 4px 12px -4px rgba(17, 19, 22, 0.12)',
        3: '0 14px 32px -12px rgba(17, 19, 22, 0.22)',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        plateReveal: {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        signalPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 180ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'plate-reveal': 'plateReveal 260ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'signal-pulse': 'signalPulse 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

export default config
