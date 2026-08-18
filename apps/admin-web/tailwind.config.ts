import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#04103D",
        brand: {
          50: "#EEF5FF",
          100: "#DCEAFF",
          200: "#BAD5FF",
          500: "#0153D6",
          600: "#0148BA",
          700: "#073B8F"
        },
        signal: {
          50: "#FFF6ED",
          100: "#FFE7D0",
          500: "#F87909",
          600: "#D86100"
        },
        canvas: "#F7F9FC"
      },
      fontFamily: {
        sans: ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
        heading: ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
        mono: ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"]
      },
      boxShadow: {
        panel: "0 1px 2px rgba(4, 16, 61, 0.04), 0 10px 30px rgba(4, 16, 61, 0.08)",
        float: "0 18px 50px rgba(4, 16, 61, 0.14)"
      },
      borderRadius: {
        "2xl": "1.125rem"
      }
    },
  },
  plugins: [],
};

export default config;
