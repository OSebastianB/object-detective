import { BrowserRouter, Route, Routes } from 'react-router'
import { Navbar } from './components/Navbar/Navbar.tsx'
import { StorageNotice } from './components/ui/StorageNotice.tsx'
import { AboutPage } from './pages/About.tsx'
import { ChallengePage } from './pages/Challenge.tsx'
import { DashboardPage } from './pages/Dashboard.tsx'
import { HistoryPage } from './pages/History.tsx'
import { NotFoundPage } from './pages/NotFound.tsx'
import { ScannerPage } from './pages/Scanner.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-dvh overflow-x-clip pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pt-16 md:pb-8">
        <Navbar />
        <StorageNotice />
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/scanner" element={<ScannerPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/challenge" element={<ChallengePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
