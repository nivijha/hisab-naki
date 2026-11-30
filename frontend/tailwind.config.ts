import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#183D32',
          dark: '#0E1F19',
          light: '#2A5A4A',
          hover: '#224E40',
          muted: '#52665B',
        },
        beige: {
          DEFAULT: '#F1E8D8',
          dark: '#E5D9C2',
          light: '#F7F2E8',
        },
        purple: {
          DEFAULT: '#A78BCE',
          dark: '#8F6FB8',
          light: '#D3C4E2',
        },
        white: '#FFFFFF',
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: '#52665B',
          foreground: '#52665B',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#183D32',
        },
      },
      borderRadius: {
        control: '10px',
        sm: '10px',
        md: '14px',
        lg: '22px',
        xl: '28px',
      },
      boxShadow: {
        control: '0 1px 2px rgba(24, 61, 50, 0.06)',
        soft: '0 18px 45px rgba(24, 61, 50, 0.10)',
        card: '0 2px 8px rgba(24, 61, 50, 0.06), 0 12px 28px rgba(24, 61, 50, 0.06)',
        dialog: '0 24px 60px rgba(14, 31, 25, 0.22)',
        forest: '0 20px 50px rgba(24, 61, 50, 0.18)',
      },
      fontFamily: {
        sans: ['var(--font-inter)'],
      },
      fontSize: {
        eyebrow: ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.12em', fontWeight: '600' }],
        label: ['0.8125rem', { lineHeight: '1.25rem', fontWeight: '600' }],
        'page-title': ['clamp(1.75rem, 4vw, 2.25rem)', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '700' }],
      },
      spacing: {
        'section': '104px',
        'card': '32px',
        'element': '24px',
        'component': '16px',
        'small': '8px',
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out forwards',
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
