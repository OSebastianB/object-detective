import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Countdown for Find It! rounds.
 * Ticks only while `running` is true; freezing `running` holds the remaining time (tab-hidden).
 */
export function useChallengeTimer(options: {
  running: boolean
  onExpire: () => void
}) {
  const { running, onExpire } = options
  const [remainingMs, setRemainingMs] = useState(0)
  const remainingRef = useRef(0)
  const onExpireRef = useRef(onExpire)
  const expiredRef = useRef(false)

  useEffect(() => {
    onExpireRef.current = onExpire
  }, [onExpire])

  const arm = useCallback((durationMs: number) => {
    const next = Math.max(0, durationMs)
    remainingRef.current = next
    expiredRef.current = next <= 0
    setRemainingMs(next)
  }, [])

  const clear = useCallback(() => {
    remainingRef.current = 0
    expiredRef.current = false
    setRemainingMs(0)
  }, [])

  const getRemainingMs = useCallback(() => remainingRef.current, [])

  useEffect(() => {
    if (!running) return

    let frameId = 0
    let last = performance.now()
    let cancelled = false

    const tick = (now: number) => {
      if (cancelled) return
      const delta = now - last
      last = now
      const next = Math.max(0, remainingRef.current - delta)
      remainingRef.current = next
      setRemainingMs(next)

      if (next <= 0) {
        if (!expiredRef.current) {
          expiredRef.current = true
          onExpireRef.current()
        }
        return
      }

      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      cancelAnimationFrame(frameId)
    }
  }, [running])

  return { remainingMs, arm, clear, getRemainingMs }
}
