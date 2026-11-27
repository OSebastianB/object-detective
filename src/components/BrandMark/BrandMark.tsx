export function BrandMark() {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 text-foreground">
      <svg viewBox="0 0 32 32" className="size-7 shrink-0 text-accent" aria-hidden="true">
        <path
          d="M9 13V9h4M23 13V9h-4M9 19v4h4M23 19v4h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="16" r="1.7" fill="currentColor" />
      </svg>
      <span className="truncate text-sm font-medium tracking-wide">Object Detective</span>
    </span>
  )
}
