/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { colors: { ink: '#172033', brand: '#E88724', line: '#E7EAF0' }, fontFamily: { sans: ['DM Sans', 'ui-sans-serif', 'system-ui'], display: ['Manrope', 'ui-sans-serif', 'system-ui'] } } },
  plugins: [],
}
