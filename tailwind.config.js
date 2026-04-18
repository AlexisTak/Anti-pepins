/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./public/**/*.html",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Space Grotesk', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
      },
      colors: {
        // Trust & Authority Design System
        gold: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#f23129',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
        // Primary: Brand Orange
        primary: {
          50: '#fff8ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f59528',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        // CTA: Brand Orange
        cta: {
          50: '#fff8ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f59528',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        // Brand colors - maintained for backwards compatibility
        brand: {
          orange: '#f59528',
          'orange-light': '#fb923c',
          gold: '#f23129',
          'gold-light': '#f87171',
          green: '#22C55E',
          'bg-dark': '#0F172A',
          'bg-light': '#FAF5FF',
          'text-dark': '#0F172A',
          'text-light': '#F8FAFC',
        },
        // Safe/Success colors
        safe: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        // Warning/Alert colors
        warning: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
      },
      animation: {
        'fadeInUp': 'fadeInUp 0.6s ease-out',
        'slideInRight': 'slideInRight 0.5s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'badge-pulse': 'badgePulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'badge-bounce': 'badgeBounce 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
        'stat-count': 'statCount 2s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'shimmer': 'shimmer 2s infinite',
        'scale-in': 'scaleIn 0.3s ease-out',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        badgePulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.05)' },
        },
        badgeBounce: {
          '0%': { transform: 'scale(0.8) translateY(0)' },
          '50%': { transform: 'scale(1.1) translateY(-5px)' },
          '100%': { transform: 'scale(1) translateY(0)' },
        },
        statCount: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      // Shadow system for Trust & Authority
      boxShadow: {
        'badge': '0 4px 12px rgba(245, 158, 11, 0.15)',
        'badge-hover': '0 8px 20px rgba(245, 158, 11, 0.25)',
        'trust-card': '0 4px 24px rgba(15, 23, 42, 0.08)',
        'trust-card-hover': '0 20px 40px rgba(15, 23, 42, 0.12)',
        'safe': '0 4px 12px rgba(34, 197, 94, 0.15)',
        'warning': '0 4px 12px rgba(239, 68, 68, 0.15)',
      },
      // Z-index scale
      zIndex: {
        'dropdown': '30',
        'sticky': '20',
        'fixed': '40',
        'modal-backdrop': '50',
        'modal': '60',
        'toast': '70',
        'tooltip': '80',
      },
      // Custom spacing for readability
      spacing: {
        'safe-x': 'max(1rem, env(safe-area-inset-left))',
      },
    },
  },
  // Accessibility and performance optimizations
  safelist: [
    'focus:ring-2',
    'focus:outline-none',
    'focus-visible:ring-2',
    'focus-visible:outline-none',
  ],
  plugins: [],
}
