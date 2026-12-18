import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // A detective's desk: dark wood, manila folders, typed paper, red ink
        desk: { DEFAULT: "#1b1815", raised: "#24201c", line: "#3a342d" },
        paper: { DEFAULT: "#f2ead8", dim: "#e6dcc5", line: "#d4c7aa" },
        manila: { DEFAULT: "#d8bd85", dark: "#b89a5e" },
        ink: { DEFAULT: "#2a241d", soft: "#5b4f41", faint: "#8a7c68" },
        stamp: { DEFAULT: "#a8322b", dark: "#86261f" },
        solved: "#3d6b39",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        type: ["var(--font-type)", "Courier New", "monospace"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [],
};

export default config;
