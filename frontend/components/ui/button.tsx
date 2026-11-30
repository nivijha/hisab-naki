'use client';

import * as React from 'react';

type Variant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';

type Size = 'default' | 'sm' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:transform-none motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98]';

const variants: Record<Variant, string> = {
  default: 'bg-purple text-forest-dark shadow-control hover:bg-purple-dark hover:text-beige focus-visible:ring-offset-beige',
  destructive: 'border border-forest-dark/20 bg-forest-dark text-beige shadow-control hover:bg-forest',
  outline: 'border border-forest/20 bg-white text-forest shadow-control hover:border-forest/40 hover:bg-beige-light',
  secondary: 'border border-beige-dark bg-beige text-forest shadow-control hover:bg-beige-dark',
  ghost: 'text-forest/80 hover:bg-beige-light hover:text-forest',
  link: 'text-forest underline-offset-4 hover:text-forest-dark hover:underline',
};

const sizes: Record<Size, string> = {
  default: 'h-11 px-4 py-2',
  sm: 'h-11 px-3',
  lg: 'h-12 px-6 text-base',
  icon: 'h-11 w-11',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        className={[base, variants[variant], sizes[size], className].filter(Boolean).join(' ')}
        ref={ref}
        {...props}
      />
    );
  },
);

Button.displayName = 'Button';
