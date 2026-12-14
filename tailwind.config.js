/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: { 950: '#07051c', 900: '#0c0a2a', 800: '#141142', 700: '#1d1858', 600: '#2a2275', 500: '#3a2f9a' },
        grape: { 300: '#c9b8ff', 400: '#a98bff', 500: '#8b5cf6', 600: '#7434f0', 700: '#5b21d6' },
        lime: { DEFAULT: '#b8f23c', 400: '#c9f76a', 500: '#b8f23c', 600: '#97d41f', 700: '#4d7c0f', 900: '#14230a' },
        fg: { DEFAULT: '#f6f4ff', 2: '#c6c0f2', 3: '#8f89c7' },
        card: { DEFAULT: '#ffffff', ink: '#17133d', mute: '#6b678f', line: '#e7e4f5', soft: '#f5f3ff' },
        price: '#0f8a3c',
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'Impact', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Barlow', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(169,139,255,.35), 0 10px 40px -10px rgba(116,52,240,.55)',
        card: '0 2px 4px rgba(7,5,28,.25), 0 18px 40px -18px rgba(7,5,28,.7)',
        lime: '0 8px 24px -8px rgba(184,242,60,.55)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'none' } },
        pop: { '0%': { transform: 'scale(.96)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        slidein: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        bump: { '0%,100%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.25)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: {
        rise: 'rise .7s cubic-bezier(.2,.7,.2,1) both',
        pop: 'pop .18s ease-out both',
        slidein: 'slidein .25s ease-out both',
        bump: 'bump .35s ease-out',
        marquee: 'marquee 22s linear infinite',
      },
    },
  },
  plugins: [],
};
