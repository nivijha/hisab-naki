import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#243B83',
          dark: '#172554',
          light: '#4169C9',
          hover: '#4169C9',
        },
        beige: {
          DEFAULT: '#F8F5EA',
          dark: '#E5E1D5',
          light: '#FFF4CC',
        },
        purple: {
          DEFAULT: '#F2C94C',
          dark: '#4169C9',
          light: '#FFF4CC',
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
          DEFAULT: '#94A3B8',
          foreground: '#94A3B8',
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
          foreground: '#243B83',
        },
        success: '#16845B',
        error: '#DC4545',
        warning: '#E9A23B',
        info: '#4169C9',
      },
      borderRadius: {
        control: '10px',
        sm: '10px',
        md: '14px',
        lg: '22px',
        xl: '28px',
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
