import { ScanLine } from 'lucide-react'
import { DetectionStats } from '../components/Dashboard/DetectionStats.tsx'
import { HeroIllustration } from '../components/Dashboard/HeroIllustration.tsx'
import { RecentObjects } from '../components/Dashboard/RecentObjects.tsx'
import { ButtonLink } from '../components/ui/ButtonLink.tsx'
import { useLocalStorage } from '../hooks/useLocalStorage.ts'
import { selectRecentHistory } from '../lib/recentHistory.ts'

export function DashboardPage() {
  const { history, stats, settings } = useLocalStorage()
  const recent = selectRecentHistory(history)

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6">
      <header className="flex flex-col items-start gap-5">
        <div className="flex max-w-xl flex-col gap-3">
          <h1 className="text-4xl font-medium tracking-tight text-balance">Discover the World Around You.</h1>
          <p className="text-base text-muted">
            Real-time object recognition in the browser. The camera image stays on your device.
          </p>
        </div>
        <ButtonLink to="/scanner">
          <ScanLine aria-hidden="true" size={18} />
          Start Scanning
        </ButtonLink>
      </header>
      <HeroIllustration />
      <DetectionStats stats={stats} />
      <RecentObjects entries={recent} lang={settings.lang} />
    </main>
  )
}
