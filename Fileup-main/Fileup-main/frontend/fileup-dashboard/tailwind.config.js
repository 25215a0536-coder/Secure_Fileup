/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        panel: "#11192a",
        surface: "#16161e",
        "surface-hover": "#1e1e2a",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(108,92,231,0.35), 0 10px 32px rgba(108,92,231,0.15)",
        "glow-sm": "0 0 0 1px rgba(108,92,231,0.2), 0 4px 16px rgba(108,92,231,0.1)",
      },
    },
  },
  plugins: [],
};
