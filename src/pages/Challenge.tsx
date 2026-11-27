import { useCallback, useEffect, useRef, useState } from 'react'
import { ChallengeArena } from '../components/Challenge/ChallengeArena.tsx'
import { ChallengeControls } from '../components/Challenge/ChallengeControls.tsx'
import { LevelPicker } from '../components/Challenge/LevelPicker.tsx'
import { ResetProgressDialog } from '../components/Challenge/ResetProgressDialog.tsx'
import { SuccessBanner } from '../components/Challenge/SuccessBanner.tsx'
import type { DetectionSelection } from '../components/DetectionOverlay/DetectionOverlay.tsx'
import type { CocoClass } from '../data/categories.ts'
import { challengeLevelById, type ChallengeLevelId } from '../data/challengeData.ts'
import { classDisplayName } from '../data/classNames.ts'
import { useCamera } from '../hooks/useCamera.ts'
import { useChallengeTimer } from '../hooks/useChallengeTimer.ts'
import { useLocalStorage } from '../hooks/useLocalStorage.ts'
import { useObjectDetection } from '../hooks/useObjectDetection.ts'
import { deriveScannerLabel } from '../lib/scannerStatus.ts'
import { checkCameraSupport } from '../services/cameraService.ts'
import {
  applySuccess,
  challengePrompt,
  createTargetTracker,
  formatChallengeClock,
  pickTarget,
  processTargetFrame,
  remainingSeconds,
  resetChallengeProgress,
  type TargetTracker,
} from '../services/challengeService.ts'
import type { ChallengeProgress } from '../types/challenge.ts'
import type { Detection } from '../types/detection.ts'

type RoundPhase = 'lobby' | 'ready' | 'running' | 'held' | 'success' | 'timeout'

export function ChallengePage() {
  const { settings, challenge, setChallenge } = useLocalStorage()

  const [phase, setPhase] = useState<RoundPhase>('lobby')
  const [levelId, setLevelId] = useState<ChallengeLevelId | null>(null)
  const [target, setTarget] = useState<CocoClass | null>(null)
  const [lastTarget, setLastTarget] = useState<CocoClass | null>(null)
  const [selected, setSelected] = useState<DetectionSelection | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [scoreEarned, setScoreEarned] = useState(0)
  const [sessionActive, setSessionActive] = useState(false)

  const trackerRef = useRef<TargetTracker>(createTargetTracker())
  const scoredRef = useRef(false)
  const targetRef = useRef<CocoClass | null>(null)
  const levelIdRef = useRef<ChallengeLevelId | null>(null)
  const phaseRef = useRef<RoundPhase>(phase)
  const challengeRef = useRef<ChallengeProgress>(challenge)
  const getRemainingMsRef = useRef<() => number>(() => 0)
  const bumpGenerationRef = useRef<() => void>(() => {})
  const clearDetectionsRef = useRef<() => void>(() => {})

  // Decision 1A: hold remaining time when tab/screen backgrounds; resume via Continue.
  const handleBackgroundRelease = useCallback(() => {
    if (phaseRef.current !== 'running') return
    setSessionActive(false)
    bumpGenerationRef.current()
    clearDetectionsRef.current()
    trackerRef.current = createTargetTracker()
    setPhase('held')
  }, [])

  const camera = useCamera({ onBackgroundRelease: handleBackgroundRelease })
  const stopCameraRef = useRef(camera.stop)
  const setChallengeRef = useRef(setChallenge)

  const level = levelId ? challengeLevelById(levelId) : null
  const minScore = level?.minConfidence ?? settings.confidence

  useEffect(() => {
    targetRef.current = target
  }, [target])

  useEffect(() => {
    levelIdRef.current = levelId
  }, [levelId])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    challengeRef.current = challenge
  }, [challenge])

  useEffect(() => {
    stopCameraRef.current = camera.stop
  }, [camera.stop])

  useEffect(() => {
    setChallengeRef.current = setChallenge
  }, [setChallenge])

  const handleExpire = useCallback(() => {
    if (phaseRef.current !== 'running') return
    if (scoredRef.current) return
    scoredRef.current = true
    setSessionActive(false)
    stopCameraRef.current()
    setPhase('timeout')
  }, [])

  const onInference = useCallback((detections: readonly Detection[]) => {
    if (phaseRef.current !== 'running') return
    if (scoredRef.current) return
    const currentTarget = targetRef.current
    const currentLevel = levelIdRef.current
    if (!currentTarget || currentLevel === null) return

    const levelConfig = challengeLevelById(currentLevel)
    const result = processTargetFrame(
      trackerRef.current,
      detections,
      currentTarget,
      levelConfig.minConfidence,
    )
    trackerRef.current = result.tracker
    if (!result.confirmed) return

    scoredRef.current = true
    const applied = applySuccess(
      challengeRef.current,
      currentLevel,
      currentTarget,
      remainingSeconds(getRemainingMsRef.current()),
    )
    setChallengeRef.current(applied.progress)
    setScoreEarned(applied.scoreEarned)
    setSessionActive(false)
    stopCameraRef.current()
    setPhase('success')
  }, [])

  const {
    modelStatus,
    loadPhase,
    slowBackend,
    detectionsRef,
    error: modelError,
    retry: retryModel,
    clearDetections,
    bumpGeneration,
  } = useObjectDetection({
    videoRef: camera.videoRef,
    wantModel: phase !== 'lobby',
    looping: sessionActive && camera.status === 'live' && phase === 'running',
    minScore,
    onInference,
  })

  useEffect(() => {
    bumpGenerationRef.current = bumpGeneration
  }, [bumpGeneration])

  useEffect(() => {
    clearDetectionsRef.current = clearDetections
  }, [clearDetections])

  // Countdown runs only while the round is live and both camera + model are ready.
  const timerRunning =
    phase === 'running' && sessionActive && camera.status === 'live' && modelStatus === 'ready'

  const { remainingMs, arm, clear, getRemainingMs } = useChallengeTimer({
    running: timerRunning,
    onExpire: handleExpire,
  })

  useEffect(() => {
    getRemainingMsRef.current = getRemainingMs
  }, [getRemainingMs])

  useEffect(() => {
    if (modelStatus !== 'error' || !sessionActive) return
    if (camera.status === 'idle' || camera.status === 'error') return
    camera.stop()
  }, [modelStatus, sessionActive, camera])

  const support = checkCameraSupport()
  const supportWarning =
    !support.ok && camera.status === 'idle' && !camera.error ? support.error.message : null

  const label = deriveScannerLabel(camera.status, modelStatus, false)
  const prompt = target ? challengePrompt(target, settings.lang) : 'Pick a level'
  const clock = formatChallengeClock(remainingMs)
  const targetLabel = target ? classDisplayName(target, settings.lang) : ''

  const beginRound = useCallback(
    (nextLevelId: ChallengeLevelId, avoid: CocoClass | null) => {
      const nextLevel = challengeLevelById(nextLevelId)
      const nextTarget = pickTarget(nextLevel, avoid)
      setLevelId(nextLevelId)
      setTarget(nextTarget)
      setLastTarget(nextTarget)
      setSelected(null)
      setScoreEarned(0)
      scoredRef.current = false
      trackerRef.current = createTargetTracker()
      clear()
      arm(nextLevel.timeLimitSec * 1000)
      setSessionActive(false)
      setPhase('ready')
    },
    [arm, clear],
  )

  const handleSelectLevel = useCallback(
    (id: ChallengeLevelId) => {
      beginRound(id, null)
    },
    [beginRound],
  )

  const handleStart = useCallback(() => {
    if (!level || !target) return
    if (phase !== 'ready' && phase !== 'held') return

    scoredRef.current = false
    trackerRef.current = createTargetTracker()
    clearDetections()
    setSelected(null)
    setSessionActive(true)
    setPhase('running')
    if (phase === 'ready') {
      arm(level.timeLimitSec * 1000)
    }
    camera.start()
  }, [arm, camera, clearDetections, level, phase, target])

  const handleSkip = useCallback(() => {
    if (!levelId || !target) return
    setSessionActive(false)
    camera.stop()
    bumpGeneration()
    clearDetections()
    beginRound(levelId, target)
  }, [beginRound, bumpGeneration, camera, clearDetections, levelId, target])

  const handleRetryRound = useCallback(() => {
    if (!level || !target) return
    scoredRef.current = false
    trackerRef.current = createTargetTracker()
    clearDetections()
    setSelected(null)
    arm(level.timeLimitSec * 1000)
    setSessionActive(true)
    setPhase('running')
    camera.start()
  }, [arm, camera, clearDetections, level, target])

  const handleQuit = useCallback(() => {
    setSessionActive(false)
    camera.stop()
    bumpGeneration()
    clearDetections()
    clear()
    setLevelId(null)
    setTarget(null)
    setSelected(null)
    setScoreEarned(0)
    scoredRef.current = false
    setPhase('lobby')
  }, [bumpGeneration, camera, clear, clearDetections])

  const handleNext = useCallback(() => {
    if (!levelId) return
    setSessionActive(false)
    camera.stop()
    bumpGeneration()
    clearDetections()
    beginRound(levelId, lastTarget)
  }, [beginRound, bumpGeneration, camera, clearDetections, lastTarget, levelId])

  const handleStop = useCallback(() => {
    if (!level) return
    setSessionActive(false)
    camera.stop()
    bumpGeneration()
    clearDetections()
    arm(level.timeLimitSec * 1000)
    scoredRef.current = false
    trackerRef.current = createTargetTracker()
    setPhase('ready')
  }, [arm, bumpGeneration, camera, clearDetections, level])

  const handleSwitch = useCallback(() => {
    bumpGeneration()
    setSelected(null)
    clearDetections()
    trackerRef.current = createTargetTracker()
    camera.switchCamera()
  }, [bumpGeneration, camera, clearDetections])

  const handleRetryCamera = useCallback(() => {
    setSessionActive(true)
    setPhase('running')
    clearDetections()
    camera.retry()
  }, [camera, clearDetections])

  const handleRetryModel = useCallback(() => {
    setSessionActive(true)
    setPhase('running')
    retryModel()
    if (camera.status === 'idle' || camera.status === 'error') {
      camera.start()
    }
  }, [camera, retryModel])

  const handleResetConfirm = useCallback(() => {
    setChallenge(resetChallengeProgress())
    setResetOpen(false)
    handleQuit()
  }, [handleQuit, setChallenge])

  const idleMessage =
    phase === 'held'
      ? 'Time is held. Camera was released because the tab was hidden or the screen locked. Tap Continue to resume.'
      : phase === 'timeout'
        ? 'Time is up. Tap Retry for the same target, or Skip for a new one.'
        : phase === 'ready'
          ? 'Camera stays off until you press Start. Timer begins after the camera and model are ready.'
          : 'Point the camera at the target object. Frames stay on this device.'

  const controlPhase =
    phase === 'ready' || phase === 'running' || phase === 'held' || phase === 'timeout'
      ? phase
      : null

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 md:py-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-medium tracking-tight">Find It!</h1>
        <p className="text-sm text-muted">
          Spot the target object before time runs out. Challenge rounds never write to scan history or
          session stats. Score = base points + remaining seconds × 2.
        </p>
      </header>

      {supportWarning ? (
        <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="status">
          {supportWarning}
        </p>
      ) : null}

      {phase === 'lobby' ? (
        <LevelPicker
          progress={challenge}
          onSelect={handleSelectLevel}
          onResetRequest={() => setResetOpen(true)}
        />
      ) : null}

      {phase !== 'lobby' && level && target ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>
              Level {level.id} · {level.name} · ≥{Math.round(level.minConfidence * 100)}% · {level.basePoints}{' '}
              pts base
            </span>
            <span aria-live="polite">Score {challenge.score}</span>
          </div>

          {phase === 'success' ? (
            <SuccessBanner
              targetLabel={targetLabel}
              scoreEarned={scoreEarned}
              totalScore={challenge.score}
              onNext={handleNext}
              onQuit={handleQuit}
            />
          ) : null}

          {phase === 'timeout' ? (
            <p
              className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
              role="status"
              aria-live="polite"
            >
              Time is up — no points this round.
            </p>
          ) : null}

          {phase === 'held' ? (
            <p
              className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3 text-sm text-muted"
              aria-live="polite"
            >
              Round paused with {formatChallengeClock(remainingMs)} left. Tap Continue when you are ready.
            </p>
          ) : null}

          <ChallengeArena
            videoRef={camera.videoRef}
            detectionsRef={detectionsRef}
            status={camera.status}
            modelStatus={modelStatus}
            loadPhase={loadPhase}
            label={label}
            error={camera.error}
            modelError={modelError}
            mirrored={camera.mirrored}
            facingMode={camera.facingMode}
            slowBackend={slowBackend}
            lang={settings.lang}
            prompt={prompt}
            clock={clock}
            selected={selected}
            onSelect={setSelected}
            idleMessage={idleMessage}
          />

          {controlPhase ? (
            <ChallengeControls
              phase={controlPhase}
              status={camera.status}
              modelStatus={modelStatus}
              canSwitch={camera.canSwitch}
              isBusy={camera.isBusy || modelStatus === 'loading'}
              canRetryCamera={camera.error?.canRetry ?? false}
              canRetryModel={modelError?.canRetry ?? false}
              onStart={handleStart}
              onSkip={handleSkip}
              onRetryRound={handleRetryRound}
              onQuit={handleQuit}
              onSwitch={handleSwitch}
              onStop={handleStop}
              onRetryCamera={handleRetryCamera}
              onRetryModel={handleRetryModel}
            />
          ) : null}
        </>
      ) : null}

      <ResetProgressDialog
        open={resetOpen}
        onConfirm={handleResetConfirm}
        onCancel={() => setResetOpen(false)}
      />
    </main>
  )
}
