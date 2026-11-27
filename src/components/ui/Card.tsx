import type { ReactNode } from 'react'

type CardProps = {
  children: ReactNode
}

export function Card({ children }: CardProps) {
  return <div className="rounded-2xl border border-foreground/10 bg-surface p-4">{children}</div>
}
