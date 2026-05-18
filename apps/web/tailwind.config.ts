import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        border: "rgb(var(--border) / <alpha-value>)",
        background: "rgb(var(--background) / <alpha-value>)",
        foreground: "rgb(var(--foreground) / <alpha-value>)",
        tertiary: "rgb(var(--tertiary-foreground) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        "muted-foreground": "rgb(var(--muted-foreground) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "accent-foreground": "rgb(var(--accent-foreground) / <alpha-value>)",
        success: "rgb(var(--success) / <alpha-value>)",
        warning: "rgb(var(--warning) / <alpha-value>)",
        danger: "rgb(var(--danger) / <alpha-value>)",
        info: "rgb(var(--info) / <alpha-value>)",
        "surface-subtle": "rgb(var(--surface-subtle) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)"
      },
      boxShadow: {
        deckr: "var(--shadow-card)",
        card: "var(--shadow-card)",
        control: "var(--shadow-control)",
        panel: "var(--shadow-panel)"
      },
      borderRadius: {
        md: "var(--radius-control)",
        lg: "var(--radius-card)",
        xl: "var(--radius-panel)",
        full: "var(--radius-button)"
      },
      fontFamily: {
        sans: ["Inter", "Geist", "SF Pro Display", "SF Pro Text", "system-ui", "sans-serif"],
        display: ["Waldenburg", "Inter", "Geist", "SF Pro Display", "system-ui", "sans-serif"],
        mono: ["Geist Mono", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
