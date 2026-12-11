import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "var(--sage)",
          100: "var(--mint)",
          200: "#B8D9CD",
          300: "#8FC1AE",
          400: "#5CA289",
          500: "var(--accent)",
          600: "#246653",
          700: "var(--action)",
          800: "var(--action)",
          900: "var(--heading)",
          950: "#081915",
        },
        stone: {
          50: "var(--canvas)",
          100: "#edf2f4",
          200: "var(--border)",
          600: "var(--ink)",
          900: "var(--heading)",
        },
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
