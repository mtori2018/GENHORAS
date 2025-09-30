/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'rosen': {
          'black': '#000000',
          'gray': '#404C4C',
          'gray-60': '#CCCCCC',
          'gray-40': '#EEEEEE',
          'gray-10': '#F5F5F5',
          'bg-light': '#FAFAFA',
          'footer': '#1D252D',
          'red': '#ef4444',
          'green': '#10b981',
          'blue': '#3b82f6',
          'orange': '#f59e0b',
        },
        'chart': {
          'primary': '#1D252D',
          'secondary': '#404C4C',
          'accent': '#6B7280',
          'success': '#10b981',
          'warning': '#f59e0b',
          'danger': '#ef4444',
        }
      },
      fontFamily: {
        'inter': ['Inter', 'sans-serif'],
        'montserrat': ['Montserrat', 'sans-serif'],
      },
      fontSize: {
        'rosen-title-1': '60px',
        'rosen-title-2': '48px',
        'rosen-title-3': '36px',
        'rosen-title-4': '24px',
        'rosen-title-5': '18px',
      }
    },
  },
  plugins: [],
}
