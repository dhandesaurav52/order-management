import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
        background: "#06111c",
        panel: "#0b1827",
        accent: {
          cyan: "#37d6ff",
          gold: "#f7b538",
          mint: "#4de2c5",
          rose: "#ff6b87",
        },
      },
      boxShadow: {
        glass: "0 24px 80px rgba(0, 0, 0, 0.28)",
      },
      backgroundImage: {
        "grid-soft":
          "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
      },
      animation: {
        floaty: "floaty 6s ease-in-out infinite",
        pulseGlow: "pulseGlow 2.5s ease-in-out infinite",
      },
      keyframes: {
        floaty: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 0 rgba(55,214,255,0.18)" },
          "50%": { boxShadow: "0 0 28px rgba(55,214,255,0.3)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;

