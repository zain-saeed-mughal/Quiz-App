export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#080c14',
          900: '#0b111c',
          850: '#0f172a',
          800: '#111827',
          700: '#1e293b',
        },
        orange: {
          DEFAULT: '#f58220',
          50: '#fff8f2',
          100: '#ffedd9',
          400: '#f58220',
          500: '#f58220',
          600: '#e57412',
        },
        accent: {
          cyan: '#22d3ee',
          blue: '#38bdf8',
          violet: '#8b5cf6',
          green: '#34d399',
          rose: '#fb7185',
          amber: '#fbbf24',
          orange: '#f58220',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Sora', 'DM Sans', 'ui-sans-serif', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 32px rgba(34, 211, 238, 0.16)',
        'glow-lg': '0 0 64px rgba(34, 211, 238, 0.2)',
        card: '0 16px 40px rgba(0, 0, 0, 0.45)',
        soft: '0 10px 30px rgba(15, 23, 42, 0.08)',
      },
      backgroundImage: {
        'quiz-radial':
          'radial-gradient(ellipse 90% 60% at 50% -22%, rgba(34,211,238,0.22), transparent 58%), radial-gradient(ellipse 50% 40% at 100% 8%, rgba(56,189,248,0.12), transparent 52%), radial-gradient(ellipse 45% 40% at 0% 90%, rgba(245,130,32,0.1), transparent 55%), linear-gradient(180deg, #0a1220 0%, #080c14 100%)',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(34,211,238,0.28)' },
          '50%': { boxShadow: '0 0 18px 3px rgba(34,211,238,0.18)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        pulseGlow: 'pulseGlow 2.4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
      transitionTimingFunction: {
        premium: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
