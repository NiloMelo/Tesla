import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    ink: "#12202B", mist: "#EEF2F5", line: "#D9E0E6", volt: "#2B47FF", coil: "#FFC21A", muted: "#5C6B78"
  }, fontFamily: { sans: ["var(--font-manrope)", "system-ui", "sans-serif"] } } },
} satisfies Config;
