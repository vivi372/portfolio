/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Pretendard Variable"', 'Pretendard', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Pretendard Variable"', 'Pretendard', 'monospace'],
      },
      colors: {
        canvas: {
          page: '#FAFAFA',
          card: '#FFFFFF',
          subtle: '#F4F4F5',
        },
        line: {
          DEFAULT: '#E4E4E7',
          strong: '#D4D4D8',
        },
        ink: {
          primary: '#09090B',
          body: '#3F3F46',
          muted: '#52525B',
          subtle: '#71717A',
        },
        brand: {
          blue: '#2563EB',
          blueHover: '#1D4ED8',
        },
      },
    },
  },
  plugins: [],
};
