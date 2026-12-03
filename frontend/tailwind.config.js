/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'dy-maroon': '#742121',
        'dy-red': '#8F3636',
        'dy-peach': '#FCC8C8',
      },
      backgroundImage: {
        // Provides a soft gradient for the login right panel
        'login': 'linear-gradient(135deg, #FCC8C8 0%, #f5e6e6 100%)',
      },
    },
  },
  plugins: [],
}
