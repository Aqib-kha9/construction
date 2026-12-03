/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Satoshi"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          sky: '#6DB6F4',
          skyDark: '#3592E8',
          skyLight: '#BCE0FD',
          espresso: '#1A120F',
          espressoSoft: '#261C18',
          surface: '#F6F7F9',
        },
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(26, 18, 15, 0.05), 0 1px 3px 0 rgba(26, 18, 15, 0.03)',
        elevated: '0 16px 36px -8px rgba(26, 18, 15, 0.16)',
      },
    },
  },
  plugins: [],
};
