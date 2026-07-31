export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050b16',
          900: '#07111f',
          850: '#0a1628',
          800: '#0f1c32',
          700: '#162742',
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
          blue: '#3b82f6',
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
        glow: '0 0 40px rgba(34, 211, 238, 0.15)',
        'glow-lg': '0 0 80px rgba(34, 211, 238, 0.2)',
        card: '0 20px 50px rgba(2, 6, 23, 0.45)',
      },
      backgroundImage: {
        'quiz-radial':
          'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(34,211,238,0.18), transparent), radial-gradient(ellipse 50% 40% at 100% 100%, rgba(139,92,246,0.12), transparent), radial-gradient(ellipse 40% 30% at 0% 80%, rgba(59,130,246,0.1), transparent)',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(34,211,238,0.35)' },
          '50%': { boxShadow: '0 0 24px 4px rgba(34,211,238,0.25)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        pulseGlow: 'pulseGlow 2s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
