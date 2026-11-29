/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#121214',
        shell: '#18181B',
        surface: '#1A1A1E',
        elevated: '#222227',
        borderDark: '#27272C',
        coral: '#F25C4D',
      },
    },
  },
  plugins: [],
}
