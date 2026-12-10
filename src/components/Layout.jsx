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

// Phones: header with the wordmark and bottom tabs. Laptops (lg and up): a sidebar.
export default function Layout({ links, role }) {
  const { session, signOut } = useAuth()
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line px-3.5 pb-[18px] pt-[26px] lg:flex">
        <Wordmark stacked className="px-2.5 text-[30px] leading-[0.85]" />
        <div className="mx-2.5 mb-6 mt-3.5 truncate text-[13px] text-muted" title={session?.user?.email}>{role}</div>
        <nav aria-label="Main" className="grid gap-0.5">
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end
              className={({ isActive }) => `group flex h-11 items-center gap-3 rounded-[10px] px-3 text-[15px] font-semibold ${isActive ? 'bg-raised text-chalk' : 'text-muted hover:bg-panel hover:text-chalk'}`}>
              {({ isActive }) => <><span className={isActive ? 'text-leather' : ''}><Icon name={icon} /></span>{label}</>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-0.5">
          <ThemeToggle withLabel />
          <button onClick={signOut} className="flex h-[42px] items-center gap-3 rounded-[10px] px-3 text-left text-sm font-medium text-muted hover:text-chalk">
            <Icon name="out" />Log out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-court pl-4 pr-3 lg:hidden">
        <Wordmark className="text-[22px]" />
        <span className="flex-1" />
        <ThemeToggle />
        <button onClick={signOut} className="grid h-11 w-11 place-items-center rounded-[10px] text-muted hover:text-chalk" aria-label="Log out">
          <Icon name="out" />
        </button>
      </header>

      <main className="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 lg:px-10 lg:pb-16 lg:pt-[34px]">
        <TeamDataProvider><Outlet /></TeamDataProvider>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid border-t border-line bg-court lg:hidden"
        style={{ gridTemplateColumns: `repeat(${links.length}, 1fr)`, paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {links.map(([to, label, icon, short]) => (
          <NavLink key={to} to={to} end
            className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-[3px] text-xs font-semibold ${isActive ? 'text-leather' : 'text-muted'}`}>
            <Icon name={icon} />{short ?? label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
