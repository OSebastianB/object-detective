import type { ModelLoadPhase } from '../services/detectionService.ts'

export function modelLoadPhaseLabel(phase: ModelLoadPhase): string | null {
  switch (phase) {
    case 'preparing-backend':
      return 'Preparing AI backend…'
    case 'downloading-model':
      return 'Downloading AI model…'
    case 'ready':
      return null
    case 'error':
      return null
    case 'idle':
      return null
  }
}
