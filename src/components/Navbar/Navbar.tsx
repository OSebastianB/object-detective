import { History, Info, LayoutDashboard, ScanLine, Target } from 'lucide-react'
import { NavLink } from 'react-router'
import { BrandMark } from '../BrandMark/BrandMark.tsx'
import { LanguageSwitch } from './LanguageSwitch.tsx'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/scanner', label: 'Scanner', icon: ScanLine, end: false },
  { to: '/challenge', label: 'Find It!', icon: Target, end: false },
  { to: '/history', label: 'History', icon: History, end: false },
  { to: '/about', label: 'About', icon: Info, end: false },
]

type NavLayout = 'bar' | 'row'

function linkClass(layout: NavLayout, isActive: boolean): string {
  const shape =
    layout === 'bar'
      ? 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[11px] leading-tight font-medium'
      : 'inline-flex min-h-11 items-center gap-2 rounded-2xl px-3 text-sm font-medium'
  const state = isActive ? 'bg-accent/15 text-accent shadow-glow' : 'text-muted hover:text-foreground'
  return `${shape} ${state} rounded-2xl transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`
}

function NavLinks({ layout }: { layout: NavLayout }) {
  return (
    <div className={layout === 'bar' ? 'mx-auto flex max-w-5xl items-stretch px-1' : 'flex min-w-0 flex-1 items-center gap-1'}>
      {NAV_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => linkClass(layout, isActive)}>
          <item.icon aria-hidden="true" size={18} className="shrink-0" />
          <span className="max-w-full truncate">{item.label}</span>
        </NavLink>
      ))}
    </div>
  )
}

export function Navbar() {
  return (
    <>
      <header className="flex items-center justify-between gap-3 px-4 py-3 md:hidden">
        <BrandMark />
        <LanguageSwitch />
      </header>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-20 overflow-hidden border-t border-foreground/10 bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <NavLinks layout="bar" />
      </nav>
      <nav aria-label="Primary" className="fixed inset-x-0 top-0 z-20 hidden overflow-hidden border-b border-foreground/10 bg-background md:block">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4">
          <BrandMark />
          <NavLinks layout="row" />
          <LanguageSwitch />
        </div>
      </nav>
    </>
  )
}
