import forms from '@tailwindcss/forms';

// Theme tokens copied from the family site so the game looks the same when
// embedded there. Colors are CSS variables defined in src/index.css.
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './launcher/**/*.{ts,tsx}',
    './shared/**/*.{ts,tsx}',
    './games/**/*.{html,ts,tsx}',
    './templates/**/*.{html,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          0: 'hsl(var(--surface-0))',
          1: 'hsl(var(--surface-1))',
          2: 'hsl(var(--surface-2))',
          3: 'hsl(var(--surface-3))',
        },
        brand: {
          DEFAULT: 'hsl(var(--brand))',
          light: 'hsl(var(--brand-light))',
          hover: 'hsl(var(--brand-hover))',
          dark: 'hsl(var(--brand-hover))',
        },
        'accent-warm': {
          DEFAULT: 'hsl(var(--accent-warm))',
          light: 'hsl(var(--accent-warm-light))',
        },
        'text-primary': 'hsl(var(--text-primary))',
        'text-secondary': 'hsl(var(--text-secondary))',
        'text-tertiary': 'hsl(var(--text-tertiary))',
        success: 'hsl(var(--success))',
        warning: 'hsl(var(--warning))',
        error: 'hsl(var(--error))',
        info: 'hsl(var(--info))',
        border: {
          DEFAULT: 'hsl(var(--border-default))',
          strong: 'hsl(var(--border-strong))',
        },
      },
      borderRadius: {
        lg: '12px',
        md: '8px',
        sm: '6px',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(45,24,16,0.04)',
        DEFAULT: '0 1px 3px rgba(45,24,16,0.06), 0 1px 2px -1px rgba(45,24,16,0.06)',
        md: '0 4px 6px -1px rgba(45,24,16,0.06), 0 2px 4px -2px rgba(45,24,16,0.06)',
        lg: '0 10px 15px -3px rgba(45,24,16,0.05), 0 4px 6px -4px rgba(45,24,16,0.05)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Lora', 'Georgia', 'serif'],
      },
      animation: {
        'slide-up': 'slideUp 0.2s ease-out',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [forms],
};
