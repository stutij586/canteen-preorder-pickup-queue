/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#101010",
        charcoal: "#181818",
        card: "#222222",
        elevated: "#292929",
        accent: {
          DEFAULT: "#FF7900",
          secondary: "#FF9A3C",
        },
        danger: "#E53935",
        success: "#22C55E",
        borderc: "#333333",
        text: {
          primary: "#FFFFFF",
          secondary: "#B3B3B3",
          muted: "#858585",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        "orange-glow": "0 0 24px rgba(255, 121, 0, 0.25)",
        "orange-glow-lg": "0 0 36px rgba(255, 121, 0, 0.35)",
        "card-dark": "0 10px 30px rgba(0, 0, 0, 0.45)",
      },
    },
  },
  plugins: [],
};
