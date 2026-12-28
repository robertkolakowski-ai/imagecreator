/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      // Litt større enn standard, så teksten er lett å lese på telefon og PC.
      fontSize: {
        '2xs': ['13px', '1.4'],
        xs: ['14px', '1.4'],
        sm: ['15px', '1.45'],
      },
      colors: {
        obsidian: {
          950: '#07080C',
          900: '#0B0D14',
          850: '#0F121B',
          800: '#141824',
          750: '#1A1F2E',
          700: '#22283B',
        },
      },
      keyframes: {
        dropdown: {
          from: { opacity: '0', transform: 'translateY(-6px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: { dropdown: 'dropdown 160ms ease-out' },
      boxShadow: {
        'studio-panel': '0 0 0 1px rgba(255,255,255,0.07), 0 18px 40px -12px rgba(0,0,0,0.65)',
        'studio-glow': '0 0 0 1px rgba(99,102,241,0.35), 0 0 28px -4px rgba(99,102,241,0.28)',
      },
    },
  },
  plugins: [],
};
