const STEPS = [
  'Camera',
  'Video frame',
  'Tensor',
  'SSD model',
  'Filtering (NMS)',
  'Bounding box',
  'UI / Audio',
] as const

/** Responsive pipeline: Camera → … → UI/Audio (SPEC §6.8). */
export function PipelineDiagram() {
  const boxW = 118
  const boxH = 44
  const gap = 28
  const startX = 12
  const y = 28
  const totalW = startX * 2 + STEPS.length * boxW + (STEPS.length - 1) * gap
  const totalH = 100

  return (
    <figure className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-3xl border border-foreground/10 bg-surface p-3 sm:p-4">
        <svg
          viewBox={`0 0 ${totalW} ${totalH}`}
          className="mx-auto h-auto w-full min-w-[42rem] text-foreground"
          role="img"
          aria-labelledby="pipeline-title pipeline-desc"
        >
          <title id="pipeline-title">Object detection pipeline</title>
          <desc id="pipeline-desc">
            Camera feeds a video frame that becomes a tensor, runs through an SSD model, is filtered
            with non-maximum suppression, then draws bounding boxes for the UI and audio narration.
          </desc>

          <defs>
            <marker
              id="pipeline-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-accent)" />
            </marker>
          </defs>

          {STEPS.map((label, index) => {
            const x = startX + index * (boxW + gap)
            const cx = x + boxW
            const nextX = cx + gap
            const highlight = index === 3 || index === 5
            return (
              <g key={label}>
                <rect
                  x={x}
                  y={y}
                  width={boxW}
                  height={boxH}
                  rx={12}
                  ry={12}
                  fill="var(--color-surface)"
                  stroke="color-mix(in srgb, var(--color-foreground) 18%, transparent)"
                  strokeWidth={1.5}
                />
                {highlight ? (
                  <rect
                    x={x + 1}
                    y={y + 1}
                    width={boxW - 2}
                    height={boxH - 2}
                    rx={11}
                    ry={11}
                    fill="none"
                    stroke="color-mix(in srgb, var(--color-accent) 55%, transparent)"
                    strokeWidth={1.25}
                  />
                ) : null}
                <text
                  x={x + boxW / 2}
                  y={y + boxH / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="var(--color-foreground)"
                  fontSize={12}
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  fontWeight={500}
                >
                  {label}
                </text>
                {index < STEPS.length - 1 ? (
                  <line
                    x1={cx + 4}
                    y1={y + boxH / 2}
                    x2={nextX - 4}
                    y2={y + boxH / 2}
                    stroke="var(--color-accent)"
                    strokeWidth={1.75}
                    strokeOpacity={0.85}
                    markerEnd="url(#pipeline-arrow)"
                  />
                ) : null}
              </g>
            )
          })}
        </svg>
      </div>
      <figcaption className="text-sm text-muted">
        On-device pipeline from camera capture to boxes and narration. Frames never leave the browser.
      </figcaption>
    </figure>
  )
}
