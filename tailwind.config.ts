import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1.25rem", // 20px mobile
        sm: "2rem",
        lg: "3rem", // 48px desktop
        xl: "4rem", // 64px desktop
      },
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        "muted-2": "hsl(var(--muted-2))",
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        success: "hsl(var(--success))",
        info: "hsl(var(--info))",
        warning: "hsl(var(--warning))",
        // Theme-specific colors
        burgundy: {
          DEFAULT: "#800020",
          50: "#f5e6e9",
          100: "#ebcdd4",
          200: "#d79aa7",
          300: "#c3677a",
          400: "#af344d",
          500: "#800020",
          600: "#660019",
          700: "#4d0013",
          800: "#33000c",
          900: "#1a0006",
        },
        amber: {
          DEFAULT: "#FFBF00",
          50: "#fff9e6",
          100: "#fff0b3",
          200: "#ffe080",
          300: "#ffd04d",
          400: "#ffc01a",
          500: "#FFBF00",
          600: "#cc9900",
          700: "#997300",
          800: "#664d00",
          900: "#332600",
        },
        rose: {
          DEFAULT: "#C08081",
          50: "#f5e6e6",
          100: "#ebcccc",
          200: "#d69999",
          300: "#c16666",
          400: "#ac3333",
          500: "#C08081",
          600: "#996667",
          700: "#734d4e",
          800: "#4d3334",
          900: "#261a1a",
        },
        emerald: {
          DEFAULT: "#50C878",
          50: "#e6f7ed",
          100: "#ccefdb",
          200: "#99dfb7",
          300: "#66cf94",
          400: "#33bf71",
          500: "#50C878",
          600: "#40a060",
          700: "#307848",
          800: "#205030",
          900: "#102818",
        },
      },
      borderRadius: {
        card: "var(--radius-card)",
        button: "var(--radius-button)",
        pill: "var(--radius-pill)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      spacing: {
        '18': '4.5rem', // 72px
        '22': '5.5rem', // 88px
        '24': '6rem', // 96px
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
