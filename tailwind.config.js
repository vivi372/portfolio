/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Pretendard Variable"', 'Pretendard', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Pretendard Variable"', 'Pretendard', 'monospace'],
      },
      colors: {
        bg: {
          deep: '#0A0A0C',
          base: '#121216',
        },
        surface: {
          card: '#1A1A22',
          elevated: '#22222E',
        },
        accent: {
          indigo: '#818CF8',
          violet: '#A78BFA',
          mint: '#10B981',
        },
        text: {
          heading: '#F8FAFC',
          body: '#CBD5E1',
          muted: '#94A3B8',
        },
      },
      backgroundImage: {
        'grid-pattern':
          'linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        'hero-glow':
          'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(99, 102, 241, 0.16), transparent 70%)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        blink: 'blink 1s step-end infinite',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
