import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { configured } from './lib/supabase'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import ShotLoader from './components/ShotLoader'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import MarkAttendance from './pages/MarkAttendance'
import Sessions from './pages/Sessions'
import Players from './pages/Players'
import ImportPast from './pages/ImportPast'
import MyAttendance from './pages/MyAttendance'
import TeamView from './pages/TeamView'

function Gate({ role, children }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <div className="grid min-h-screen place-items-center text-muted">Loading</div>
  if (!session || !profile) return <Navigate to="/login" replace />
  if (role && profile.role !== role) return <Navigate to="/" replace />
  return children
}

// Plays the 3D shot on first load (looping until login is ready) and once on each page change.
function RouteLoader() {
  const { pathname } = useLocation()
  const { loading } = useAuth()
  const [run, setRun] = useState(1)
  const showing = useRef(true)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!showing.current) { showing.current = true; setRun((r) => r + 1) }
  }, [pathname])
  // Lets page animations wait until the shot is over (see .jersey-fill).
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-shot', !!run) }, [run])
  if (!run) return null
  return <ShotLoader key={run} hold={loading} onDone={() => { showing.current = false; setRun(0) }} />
}

function Home() {
  const { profile } = useAuth()
  return <Navigate to={profile?.role === 'admin' ? '/admin' : '/me'} replace />
}

const adminLinks = [
  ['/admin', 'Overview', 'home'],
  ['/admin/mark', 'Mark attendance', 'mark', 'Mark'],
  ['/admin/players', 'Players', 'players'],
  ['/admin/sessions', 'Sessions', 'sessions'],
  ['/admin/import', 'Past data', 'upload', 'Import'],
]
const playerLinks = [
  ['/me', 'My attendance', 'me', 'Me'],
  ['/team', 'Team', 'team'],
]

export default function App() {
  if (!configured) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <div className="card">
          <h1 className="text-lg font-semibold">Backend not connected</h1>
          <p className="mt-2 text-sm text-muted">
            Create a <code>.env</code> file (copy <code>.env.example</code>) with your Supabase URL and anon key,
            then restart <code>npm run dev</code>. See SETUP.md.
          </p>
        </div>
      </div>
    )
  }
  return (
    <AuthProvider>
      <BrowserRouter>
        <RouteLoader />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Gate><Home /></Gate>} />
          <Route element={<Gate role="admin"><Layout links={adminLinks} role="Signed in as admin" /></Gate>}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/mark" element={<MarkAttendance />} />
            <Route path="/admin/sessions" element={<Sessions />} />
            <Route path="/admin/players" element={<Players />} />
            <Route path="/admin/import" element={<ImportPast />} />
          </Route>
          <Route element={<Gate role="player"><Layout links={playerLinks} role="Signed in as player" /></Gate>}>
            <Route path="/me" element={<MyAttendance />} />
            <Route path="/team" element={<TeamView />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
