/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF9F7',    // the page: a very faint warm white
        porcelain: '#FBF9F7', // alias used by the dashboard
        linen: '#F4ECE5',    // raised surfaces and image plates
        blush: '#F0DED2',    // soft peach, taken from the campaign photography
        sand: '#E9DED4',     // hairline-tinted bands
        ink: '#211B1A',      // text
        mocha: '#6A5F5C',    // secondary text
        gold: '#8F6E26',     // the logo gold, deepened so it reads as text
        brass: '#B8963F',    // the logo gold as drawn: lines and fills only
        noir: '#17120F',     // the one dark band, where the gold logo sits native
        red: '#9B2C2C',
      },
      fontFamily: {
        display: ['Marcellus', 'Cormorant Garamond', 'Georgia', 'serif'],
        body: ['"Hanken Grotesk Variable"', '"Hanken Grotesk"', 'system-ui', 'sans-serif'],
      },
      transitionTimingFunction: { silk: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
}
