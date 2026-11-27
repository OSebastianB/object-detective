import { Pause, Play, Square, Volume2 } from 'lucide-react'
import { Button } from '../ui/Button.tsx'
import type { SpeechIssue, SpeechPlaybackStatus } from '../../services/audioService.ts'

type AudioPlayerProps = {
  supported: boolean
  status: SpeechPlaybackStatus
  issue: SpeechIssue | null
  onListen: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
}

export function AudioPlayer({
  supported,
  status,
  issue,
  onListen,
  onPause,
  onResume,
  onStop,
}: AudioPlayerProps) {
  const disabled = !supported
  const speaking = status === 'speaking'
  const paused = status === 'paused'

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {!speaking && !paused ? (
          <Button
            type="button"
            variant="primary"
            disabled={disabled}
            aria-label="Listen"
            onClick={onListen}
          >
            <Volume2 aria-hidden="true" size={18} />
            Listen
          </Button>
        ) : null}

        {speaking ? (
          <Button type="button" variant="secondary" aria-label="Pause speech" onClick={onPause}>
            <Pause aria-hidden="true" size={18} />
            Pause
          </Button>
        ) : null}

        {paused ? (
          <Button type="button" variant="primary" aria-label="Resume speech" onClick={onResume}>
            <Play aria-hidden="true" size={18} />
            Resume
          </Button>
        ) : null}

        {speaking || paused ? (
          <Button type="button" variant="ghost" aria-label="Stop speech" onClick={onStop}>
            <Square aria-hidden="true" size={16} />
            Stop
          </Button>
        ) : null}
      </div>

      {disabled ? (
        <p className="text-xs text-muted" role="status">
          Speech synthesis is not supported in this browser. Listen stays disabled.
        </p>
      ) : null}

      {!disabled && issue ? (
        <p className="text-xs text-danger" role="status">
          {issue.message}
        </p>
      ) : null}
    </div>
  )
}
