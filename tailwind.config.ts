import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./emails/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#f6f1e8",
        foreground: "#1f2937",
        surface: "#fffaf2",
        line: "#e5dccd",
        primary: {
          DEFAULT: "#b45309",
          foreground: "#fff7ed",
        },
        danger: {
          DEFAULT: "#b91c1c",
          foreground: "#fef2f2",
        },
        success: {
          DEFAULT: "#166534",
          foreground: "#f0fdf4",
        },
        muted: "#6b7280",
      },
      fontFamily: {
        display: ["Georgia", "Cambria", "Times New Roman", "serif"],
        sans: ["ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 18px 40px rgba(31, 41, 55, 0.08)",
      },
      backgroundImage: {
        hero: "radial-gradient(circle at top left, rgba(251, 191, 36, 0.28), transparent 36%), linear-gradient(135deg, #fffaf2 0%, #f6f1e8 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
