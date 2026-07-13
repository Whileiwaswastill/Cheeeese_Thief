/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cheese: {
          50: '#FFFDF5',
          100: '#FFF8E7',
          200: '#FFEDB3',
          300: '#FFE180',
          400: '#FFD54D',
          500: '#FFC91A',
          600: '#E6AF00',
          700: '#B38900',
          800: '#806300',
          900: '#4D3D00',
        },
        mouse: {
          50: '#F5F3F2',
          100: '#E8E4E2',
          200: '#C5BFBA',
          300: '#A29A93',
          400: '#8B8682',
          500: '#6B6561',
          600: '#554F4C',
          700: '#403B38',
          800: '#2A2624',
          900: '#151312',
        },
        thief: {
          400: '#FF6B6B',
          500: '#EE5A5A',
        },
      },
      fontFamily: {
        cartoon: ['"Nunito"', '"Fredoka One"', 'cursive', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'cheese': '0 8px 30px rgba(255, 201, 26, 0.3)',
        'card': '0 4px 20px rgba(0, 0, 0, 0.08)',
        'btn': '0 4px 12px rgba(0, 0, 0, 0.15)',
      },
      animation: {
        'bounce-slow': 'bounce 2s infinite',
        'shake': 'shake 0.6s ease-in-out',
        'float': 'float 3s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-15deg)' },
          '75%': { transform: 'rotate(15deg)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255, 201, 26, 0.4)' },
          '50%': { boxShadow: '0 0 40px rgba(255, 201, 26, 0.8)' },
        },
      },
    },
  },
  plugins: [],
};
