import { useEffect, useMemo, useState } from 'react'
import { Download, Share2, X } from 'lucide-react'
import {
  canShareSnapshotFile,
  revokeSnapshotUrl,
  shareSnapshotFile,
  triggerDownload,
  type SnapshotResult,
} from '../../services/snapshotService.ts'
import { Button } from '../ui/Button.tsx'

type SnapshotPreviewProps = {
  snapshot: SnapshotResult
  onClose: () => void
}

export function SnapshotPreview({ snapshot, onClose }: SnapshotPreviewProps) {
  const [shareError, setShareError] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)

  const file = useMemo(
    () => new File([snapshot.blob], snapshot.fileName, { type: 'image/png' }),
    [snapshot.blob, snapshot.fileName],
  )
  const canShare = canShareSnapshotFile(file)

  useEffect(() => {
    return () => {
      revokeSnapshotUrl(snapshot.objectUrl)
    }
  }, [snapshot.objectUrl])

  const handleDownload = () => {
    triggerDownload(snapshot.blob, snapshot.fileName)
  }

  const handleShare = () => {
    setShareError(null)
    setSharing(true)
    void shareSnapshotFile(file)
      .then((result) => {
        if (result === 'unavailable') {
          setShareError('Sharing files is not supported in this browser.')
        }
      })
      .catch(() => {
        setShareError('Could not share the snapshot.')
      })
      .finally(() => {
        setSharing(false)
      })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Snapshot preview"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-3 overflow-auto rounded-3xl border border-foreground/10 bg-surface p-4 shadow-glow">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-medium tracking-tight">Snapshot</h2>
          <Button variant="ghost" onClick={onClose} aria-label="Close snapshot preview" className="px-3">
            <X aria-hidden="true" size={18} />
          </Button>
        </div>

        <img
          src={snapshot.objectUrl}
          alt="Captured detection snapshot"
          className="max-h-[60dvh] w-full rounded-2xl object-contain bg-background"
        />

        <p className="text-xs text-muted">
          {snapshot.detections.length === 0
            ? 'No objects above the confidence threshold in this frame.'
            : `${snapshot.detections.length} object${snapshot.detections.length === 1 ? '' : 's'} in this frame. Saved only if you download or share.`}
        </p>

        {shareError ? (
          <p className="text-sm text-danger" role="alert">
            {shareError}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={handleDownload} aria-label="Download PNG">
            <Download aria-hidden="true" size={18} />
            Download PNG
          </Button>
          {canShare ? (
            <Button
              variant="secondary"
              onClick={handleShare}
              disabled={sharing}
              aria-label="Share snapshot"
            >
              <Share2 aria-hidden="true" size={18} />
              Share
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
