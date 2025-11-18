/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [
    // 移除 @tailwindcss/typography，因為它與 Tailwind v4 不兼容
    // require('@tailwindcss/typography'),
  ],
}