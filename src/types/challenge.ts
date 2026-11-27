export interface ChallengeProgress {
  score: number
  completed: Record<string, number>
  unlockedLevel: 1 | 2 | 3
}
