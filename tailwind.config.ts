import type { Config } from "tailwindcss"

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
          blue: "#3B4AD5",
          darkblue: "#2030C0",
          yellow: "#FCD21D",
          yellowtext: "#6F5A00",
        },
        text: {
          primary: "#1A1C1C",
          secondary: "#4D4632",
          muted: "#6B7280",
          onprimary: "#FFFBFF",
        },
        surface: {
          card: "#FFFFFF",
          low: "#F3F3F5",
        },
        border: {
          default: "#E5E7EB",
        },
        status: {
          success: "#15803D",
          warning: "#92400E",
          error: "#BA1A1A",
          info: "#005FB0",
          pending: "#715C00",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
}
export default config