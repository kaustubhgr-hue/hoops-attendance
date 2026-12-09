import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Icon from './Icon'
import ThemeToggle from './ThemeToggle'
import { TeamDataProvider } from '../lib/useTeamData'

export function Wordmark({ className = '' }) {
  return <span className={`display tracking-wide ${className}`}>CHRIST BYC <span className="text-leather">BASKETBALL</span></span>
}

export default function Layout({ links, role }) {
  const { session, signOut } = useAuth()
  return (
    <div className="min-h-screen pb-20 lg:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-court">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 xl:gap-6">
          <Wordmark className="shrink-0 whitespace-nowrap text-xl sm:text-2xl" />
          <span className="hidden shrink-0 rounded border border-line px-2 py-0.5 text-xs font-medium text-muted sm:inline">{role}</span>
          <nav className="hidden gap-1 lg:flex">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end
                className={({ isActive }) => `whitespace-nowrap rounded-md px-2.5 py-1.5 text-[15px] font-medium ${isActive ? 'bg-raised text-chalk' : 'text-muted hover:text-chalk'}`}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-1">
            <ThemeToggle />
            <button onClick={signOut} className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-2 text-sm text-muted hover:text-chalk" aria-label="Log out" title={`Signed in as ${session?.user?.email ?? ""}`}>
              <Icon name="out" /><span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6"><TeamDataProvider><Outlet /></TeamDataProvider></main>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid border-t border-line bg-court lg:hidden"
        style={{ gridTemplateColumns: `repeat(${links.length}, 1fr)`, paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {links.map(([to, label, icon, short]) => (
          <NavLink key={to} to={to} end
            className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${isActive ? 'text-leather' : 'text-muted'}`}>
            <Icon name={icon} />{short ?? label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
