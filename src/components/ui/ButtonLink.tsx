import type { ReactNode } from 'react'
import { Link } from 'react-router'

type ButtonLinkProps = {
  to: string
  children: ReactNode
}

export function ButtonLink({ to, children }: ButtonLinkProps) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-medium text-background transition-opacity duration-200 hover:opacity-90 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {children}
    </Link>
  )
}
