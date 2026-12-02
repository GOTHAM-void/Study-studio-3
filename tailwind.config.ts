import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        recessed: "var(--bg-recessed)",
        border: "var(--border-subtle)",
        ink: "var(--text-primary)",
        muted: "var(--text-muted)",
        accent: "var(--accent-primary)",
        "accent-hover": "var(--accent-hover)",
        sage: "var(--semantic-sage)",
        ochre: "var(--semantic-ochre)",
        danger: "var(--semantic-danger)",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        outer: "12px",
        inner: "8px",
      },
    },
  },
  plugins: [],
};

export default config;
