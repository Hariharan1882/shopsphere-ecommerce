/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#071422',
          900: '#0B1F33',
          800: '#0F2942',
          700: '#163B5E',
        },
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#2563EB',
          600: '#1D4ED8',
          700: '#1E40AF',
        },
        saffron: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
        },
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(15, 41, 66, 0.06), 0 1px 4px -1px rgba(15, 41, 66, 0.04)',
        card: '0 8px 30px -10px rgba(15, 41, 66, 0.12)',
        elevated: '0 20px 48px -16px rgba(15, 41, 66, 0.22)',
      },
    },
  },
  plugins: [],
};
