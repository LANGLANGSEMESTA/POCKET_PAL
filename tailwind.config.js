/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        noto: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      colors: {
        primary: '#C62828',
        secondary: '#8D6E63',
        accent: '#D4AF37',
        background: '#F5E6CA',
        csca: {
          light: '#FFF8E7',
          dark: '#1A1A1A',
        },
      },
    },
  },
  plugins: [],
};
