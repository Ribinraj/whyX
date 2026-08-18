import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#04103D",
        brand: "#0153D6",
        signal: "#F87909",
        canvas: "#F7F9FC",
        mist: "#E8EEF8",
        success: "#16794A"
      },
      fontFamily: {
        display: ["var(--font-outfit)", "Avenir Next", "Arial", "sans-serif"],
        body: ["var(--font-work-sans)", "Avenir", "Arial", "sans-serif"]
      },
      boxShadow: {
        float: "0 24px 80px rgba(4, 16, 61, 0.12)",
        card: "0 12px 36px rgba(4, 16, 61, 0.08)"
      },
      borderRadius: {
        "4xl": "2rem"
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        breathe: {
          "0%, 100%": { transform: "scale(1)", opacity: "0.55" },
          "50%": { transform: "scale(1.05)", opacity: "0.8" }
        }
      },
      animation: {
        rise: "rise 500ms ease-out both",
        breathe: "breathe 5s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

export default config;
