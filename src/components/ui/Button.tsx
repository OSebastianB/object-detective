import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

type ButtonProps = {
  children: ReactNode
  variant?: ButtonVariant
} & ButtonHTMLAttributes<HTMLButtonElement>

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-background hover:opacity-90 disabled:bg-accent/40 disabled:text-background/70',
  secondary:
    'border border-foreground/15 bg-surface text-foreground hover:border-foreground/30 disabled:text-muted',
  danger:
    'border border-danger/40 bg-danger/10 text-danger hover:bg-danger/15 disabled:opacity-50',
  ghost: 'bg-transparent text-muted hover:text-foreground disabled:opacity-50',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { children, variant = 'secondary', className = '', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-medium transition-opacity duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed ${VARIANT_CLASS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
})
