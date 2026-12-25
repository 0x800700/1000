/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        felt: {
          green: '#1b4332',
          dark: '#081c15',
          burgundy: '#4a0e17',
          midnight: '#0b1d3a',
        },
        wood: {
          mahogany: '#2c1810',
          amber: '#8B4513',
          gold: '#c99738',
        }
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'serif'],
      }
    },
  },
  plugins: [],
}
