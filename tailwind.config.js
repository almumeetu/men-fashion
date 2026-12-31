/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './sections/**/*.{js,ts,jsx,tsx,mdx}',
    './fashion4/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#E58A3E',
          500: '#C85E1B',
          600: '#B04D14',
          700: '#8E3B0F',
          800: '#72300E',
          900: '#5C260B',
        },
        obsidian: {
          950: '#05070A',
          900: '#090C10',
          850: '#0E1319',
          800: '#131A22',
          700: '#1D2631',
          600: '#2D3A4A',
        },
        frost: {
          50: '#F7F8FA',
          100: '#EFF2F5',
          200: '#E2E6EC',
          300: '#CBD2DC',
        },
        ink: {
          DEFAULT: '#090C10',
          900: '#090C10',
          800: '#18202A',
          700: '#2B3645',
          600: '#4A5568',
          500: '#64748B',
          400: '#94A3B8',
        },
      },
      fontFamily: {
        display: ['var(--font-bengali)', 'var(--font-latin-display)', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['var(--font-bengali)', 'var(--font-latin-body)', 'system-ui', '-apple-system', 'sans-serif'],
        latin: ['var(--font-latin-display)', 'var(--font-latin-body)', 'system-ui', 'sans-serif'],
        bengali: ['var(--font-bengali)', 'sans-serif'],
      },
      borderRadius: {
        global: '5px',
      },
      maxWidth: {
        1440: '1440px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(9,12,16,0.04), 0 10px 28px -16px rgba(9,12,16,0.12)',
        lift: '0 8px 24px -8px rgba(9,12,16,0.35)',
        glow: '0 10px 28px -10px rgba(200,94,27,0.45)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shine: {
          '0%': { transform: 'translateX(-120%) skewX(-20deg)' },
          '60%, 100%': { transform: 'translateX(220%) skewX(-20deg)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fade-in 0.35s ease-out both',
        shine: 'shine 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
