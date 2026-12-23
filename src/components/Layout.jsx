import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Icon from './Icon'
import ThemeToggle from './ThemeToggle'
import { TeamDataProvider } from '../lib/useTeamData'

export function Wordmark({ className = '', stacked = false }) {
  return (
    <span className={`display whitespace-nowrap ${className}`}>
      CHRIST BYC{stacked ? <br /> : ' '}<span className="text-leather">BASKETBALL</span>
    </span>
  )
}

// Marking attendance is the job admins do most, so on phones it takes the middle of the tab bar.
function tabOrder(links) {
  const mark = links.find((l) => l[2] === 'mark')
  if (!mark) return links
  const rest = links.filter((l) => l !== mark)
  return [...rest.slice(0, 2), mark, ...rest.slice(2)]
}

// Phones: header with the wordmark and bottom tabs. Laptops (lg and up): a sidebar.
export default function Layout({ links, role }) {
  const { session, signOut } = useAuth()
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-panel px-3 pb-4 pt-7 lg:flex">
        <Wordmark stacked className="px-3 text-[30px] leading-[0.85]" />
        <nav aria-label="Main" className="mt-8 grid gap-1">
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end
              className={({ isActive }) => `flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors ${isActive ? 'bg-raised text-chalk' : 'text-muted hover:text-chalk'}`}>
              <Icon name={icon} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-1">
          <div className="mb-1 truncate px-3 text-[13px] text-muted" title={session?.user?.email}>{role}</div>
          <ThemeToggle withLabel />
          <button onClick={signOut} className="flex h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-muted hover:text-chalk">
            <Icon name="out" />Log out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 bg-court/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center pl-4 pr-1.5">
          <Wordmark className="mr-auto text-[22px]" />
          <ThemeToggle />
          <button onClick={signOut} className="btn-icon" aria-label="Log out"><Icon name="out" /></button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] px-4 pb-32 pt-4 lg:px-12 lg:pb-20 lg:pt-10">
        <TeamDataProvider><Outlet /></TeamDataProvider>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-court/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid h-[68px] max-w-md items-center px-1.5" style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}>
          {tabOrder(links).map(([to, label, icon, short]) => (
            <NavLink key={to} to={to} end aria-label={label}
              className={({ isActive }) => `mx-auto flex h-[52px] w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition active:scale-95 ${
                icon === 'mark' ? `max-w-[66px] rounded-2xl ${isActive ? 'bg-raised text-leather' : 'bg-leather text-on-accent'}` : isActive ? 'text-chalk' : 'text-muted'}`}>
              <Icon name={icon} className="h-[22px] w-[22px]" />{short ?? label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
