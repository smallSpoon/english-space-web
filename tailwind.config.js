/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: { gold: "#9A7414", cream: "#F7F3EB", accent: "#C8432B" },
    },
  },
  plugins: [],
};
