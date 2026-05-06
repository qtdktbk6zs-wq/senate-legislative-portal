'use client'

import { ButtonHTMLAttributes, forwardRef } from 'react'
import { Spinner } from './Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'destructive'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', loading = false, disabled, children, className = '', ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed'

    const variants: Record<ButtonVariant, string> = {
      primary:
        'bg-accent text-white hover:bg-accent-hover disabled:bg-[#e5e5e5] disabled:text-[#9a9a9a]',
      secondary:
        'bg-white text-ink border border-border-strong hover:bg-surface disabled:bg-[#e5e5e5] disabled:text-[#9a9a9a]',
      destructive:
        'bg-white text-error border border-[#c9a0a0] hover:bg-error-bg disabled:bg-[#e5e5e5] disabled:text-[#9a9a9a]',
    }

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${base} ${variants[variant]} ${className}`}
        style={{ borderRadius: '2px' }}
        {...props}
      >
        {loading && <Spinner size="sm" />}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
