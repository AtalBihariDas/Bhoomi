import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F0F6F4",
          100: "#DBECE5",
          200: "#B8D9CD",
          300: "#8FC1AE",
          400: "#5CA289",
          500: "#36826B",
          600: "#246653",
          700: "#1C5142",
          800: "#173F35", // Primary deep green specified in prompt
          900: "#0F2B24",
          950: "#081915",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          warm: "#F5F4EF", // Warm off-white background from prompt
          subtle: "#EFECE6",
          dark: "#1A2522",
        },
        charcoal: {
          50: "#ECEFF1",
          100: "#CFD8DC",
          200: "#B0BEC5",
          300: "#90A4AE",
          400: "#78909C",
          500: "#607D8B",
          600: "#546E7A",
          700: "#455A64",
          800: "#37474F",
          900: "#263238", // Charcoal primary text from prompt
        },
        accent: {
          gold: "#D97706",
          goldLight: "#FEF3C7",
          emerald: "#0D5C46",
          amber: "#F59E0B",
          red: "#DC2626",
          blue: "#2563EB",
        }
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        serif: ["Merriweather", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)",
        elevated: "0 4px 6px -1px rgba(23, 63, 53, 0.08), 0 2px 4px -1px rgba(23, 63, 53, 0.04)",
        floating: "0 10px 25px -5px rgba(23, 63, 53, 0.12), 0 8px 10px -6px rgba(23, 63, 53, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
