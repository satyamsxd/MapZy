/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  safelist: [
    { pattern: /bg-(blue|emerald|amber|violet|rose|red|green|orange)-(50|100|200|400|500|600|800)/ },
    { pattern: /text-(blue|emerald|amber|violet|rose|red|green|orange)-(400|500|600|700|800)/ },
    { pattern: /border-(blue|emerald|amber|violet|rose|red|green|orange)-(200|500)/ },
    { pattern: /from-(blue|emerald|amber|violet|rose|red|green|orange)-(400|500|600)/ },
    { pattern: /to-(blue|emerald|amber|violet|rose|red|green|orange)-(500|600|700)/ },
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
      },
      animation: {
        'fade-in':     'fadeIn 0.5s ease-out forwards',
        'slide-up':    'slideUp 0.6s cubic-bezier(0.16,1,0.3,1) forwards',
        'slide-down':  'slideDown 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
        'scale-in':    'scaleIn 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
        'bounce-in':   'bounceIn 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards',
        'shimmer':     'shimmer 2s linear infinite',
        'float':       'float 6s ease-in-out infinite',
        'pulse-soft':  'pulseSoft 2s ease-in-out infinite',
        'wiggle':      'wiggle 0.5s ease-in-out',
        'spin-slow':   'spin 3s linear infinite',
        'gradient':    'gradientShift 8s ease infinite',
        'stagger-1':   'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) 0.05s forwards',
        'stagger-2':   'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) 0.1s forwards',
        'stagger-3':   'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) 0.15s forwards',
        'stagger-4':   'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) 0.2s forwards',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%':   { opacity: '0', transform: 'translateY(-12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        bounceIn: {
          '0%':   { opacity: '0', transform: 'scale(0.85)' },
          '60%':  { opacity: '1', transform: 'scale(1.04)' },
          '100%': { transform: 'scale(1)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '33%':      { transform: 'translateY(-8px) rotate(1deg)' },
          '66%':      { transform: 'translateY(-4px) rotate(-1deg)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.7' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%':      { transform: 'rotate(-3deg)' },
          '75%':      { transform: 'rotate(3deg)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%':      { backgroundPosition: '100% 50%' },
        },
      },
      boxShadow: {
        'glass':       '0 8px 32px 0 rgba(31, 38, 135, 0.12)',
        'card':        '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.03)',
        'card-hover':  '0 12px 28px -4px rgba(0,0,0,0.10), 0 4px 8px -4px rgba(0,0,0,0.04)',
        'elevated':    '0 24px 56px -12px rgba(0,0,0,0.18)',
        'btn':         '0 2px 6px rgba(79,70,229,0.25)',
        'btn-hover':   '0 6px 20px rgba(79,70,229,0.35)',
        'inner-glow':  'inset 0 1px 0 rgba(255,255,255,0.15)',
        'ring-brand':  '0 0 0 3px rgba(99,102,241,0.15)',
      },
      backdropBlur: {
        'xs': '2px',
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'smooth': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
