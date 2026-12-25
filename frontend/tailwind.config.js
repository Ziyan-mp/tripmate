/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#EEF5F2',
          100: '#D4E6DF',
          200: '#A9CEBE',
          500: '#246B56',
          600: '#1C5B48',
          700: '#174C3C',
          800: '#123D30',
          900: '#0D2C23',
        },
        sunset: {
          50: '#FDF4EC',
          100: '#FAE3CE',
          300: '#F1BA85',
          400: '#ECA96C',
          500: '#E89A55',
          600: '#D47F34',
        },
        cream: '#F8F7F2',
        charcoal: '#222826',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'Poppins', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(23, 76, 60, 0.08), 0 2px 6px -1px rgba(23, 76, 60, 0.04)',
        card: '0 8px 30px -6px rgba(23, 76, 60, 0.10)',
      },
    },
  },
  plugins: [],
}
