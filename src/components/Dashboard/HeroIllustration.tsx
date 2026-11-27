export function HeroIllustration() {
  return (
    <figure className="flex flex-col gap-3">
      <div
        aria-hidden="true"
        className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-foreground/10 bg-surface sm:aspect-video"
      >
        <div className="absolute inset-0 bg-scan-grid" />
        <div className="absolute inset-x-8 top-1/2 h-0.5 bg-accent motion-safe:animate-scan-line" />
        <div className="absolute top-[18%] left-[10%] h-[34%] w-[30%] rounded-xl border-2 border-accent motion-safe:animate-box-pulse" />
        <div className="absolute top-[46%] left-[54%] h-[28%] w-[32%] rounded-xl border-2 border-accent motion-safe:animate-box-pulse motion-safe:[animation-delay:400ms]" />
      </div>
      <figcaption className="text-sm text-muted">Illustration, not a detection result</figcaption>
    </figure>
  )
}
