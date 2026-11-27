import { useEffect, useEffectEvent } from 'react'
import { X } from 'lucide-react'
import type { CocoClass } from '../../data/categories.ts'
import { buildNarration, getObjectInfo } from '../../data/objectDatabase.ts'
import { useSpeech } from '../../hooks/useSpeech.ts'
import { formatScore } from '../../lib/format.ts'
import type { Lang } from '../../types/object.ts'
import { AudioPlayer } from '../AudioPlayer/AudioPlayer.tsx'
import { Button } from '../ui/Button.tsx'
import { CategoryIcon } from '../ui/CategoryIcon.tsx'

export type ObjectInfoSelection = {
  className: CocoClass
  score: number
}

type ObjectInfoCardProps = {
  selection: ObjectInfoSelection
  lang: Lang
  onClose: () => void
}

export function ObjectInfoCard({ selection, lang, onClose }: ObjectInfoCardProps) {
  const info = getObjectInfo(selection.className)
  const speech = useSpeech()
  const name = info.name[lang]
  const description = info.description[lang]
  const uses = info.uses[lang]
  const funFact = info.funFact?.[lang]

  const stopSpeech = useEffectEvent(() => {
    speech.stop()
  })

  useEffect(() => {
    stopSpeech()
  }, [selection.className, selection.score, lang])

  useEffect(() => {
    return () => {
      stopSpeech()
    }
  }, [])

  const handleListen = () => {
    speech.speak(buildNarration(info, lang), lang)
  }

  const handleClose = () => {
    speech.stop()
    onClose()
  }

  return (
    <section
      className="rounded-2xl border border-foreground/10 bg-surface px-4 py-4"
      aria-label="Object information"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
            <CategoryIcon category={info.category} size={20} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-medium tracking-tight text-foreground">{name}</h2>
            <p className="mt-1 text-sm text-muted">
              {info.category} · {formatScore(selection.score)}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="shrink-0 px-3"
          aria-label="Close object information"
          onClick={handleClose}
        >
          <X aria-hidden="true" size={18} />
        </Button>
      </div>

      {info.isGeneric ? (
        <p className="mt-3 inline-flex rounded-xl border border-foreground/10 bg-background/60 px-2.5 py-1 text-xs font-medium text-muted">
          Generic information
        </p>
      ) : null}

      <dl className="mt-3 flex flex-col gap-3 text-sm">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted">Description</dt>
          <dd className="mt-1 text-foreground">{description}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted">Uses</dt>
          <dd className="mt-1 text-foreground">{uses}</dd>
        </div>
        {funFact ? (
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">Fun fact</dt>
            <dd className="mt-1 text-foreground">{funFact}</dd>
          </div>
        ) : null}
      </dl>

      <p className="mt-3 text-xs text-muted">
        Text comes from the local object database, not from AI analysis of this specific item.
      </p>

      <div className="mt-4">
        <AudioPlayer
          supported={speech.supported}
          status={speech.status}
          issue={speech.issue}
          onListen={handleListen}
          onPause={speech.pause}
          onResume={speech.resume}
          onStop={speech.stop}
        />
      </div>
    </section>
  )
}
