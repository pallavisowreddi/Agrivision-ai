/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          darkest: '#03140e',
          darker: '#062319',
          dark: '#0a3426',
          panel: 'rgba(7, 35, 27, 0.72)',
          card: 'rgba(12, 48, 38, 0.65)',
          border: 'rgba(67, 229, 165, 0.25)',
          borderHover: 'rgba(67, 229, 165, 0.6)',
          emerald: '#10b981',
          mint: '#43e5a5',
          mintLight: '#7fffd4',
          lime: '#84cc16',
          warning: '#f59e0b',
          danger: '#ef4444',
          text: '#f1fbf6',
          muted: '#8eab9f',
        }
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'fade-up': 'fadeUp 0.8s ease-out forwards',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'beam-pulse': 'beamPulse 2.8s ease infinite',
        'scan-move': 'scanMove 3s linear infinite',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        beamPulse: {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '0.8' },
        },
        scanMove: {
          '0%': { transform: 'translateY(0)', opacity: '0' },
          '10%': { opacity: '1' },
          '100%': { transform: 'translateY(-170px)', opacity: '0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      }
    },
  },
  plugins: [],
}
