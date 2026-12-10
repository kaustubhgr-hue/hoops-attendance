import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import HoopGame from '../components/HoopGame'
import ThemeToggle from '../components/ThemeToggle'
import { Segmented } from '../components/ui'

export default function Login() {
  const nav = useNavigate()
  const { session, profile, loading } = useAuth()
  const [tab, setTab] = useState('player')
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  // Already logged in with the right role → go in. Wrong tab → sign out with a message.
  useEffect(() => {
    if (loading || !session) return
    if (!profile) { supabase.auth.signOut(); setMsg({ err: true, text: 'No team account found for this email.' }); return }
    if (profile.role !== tab) {
      supabase.auth.signOut()
      setMsg({ err: true, text: profile.role === 'admin' ? 'This is an admin account. Switch to Admin to sign in.' : 'This account isn’t an admin. Switch to Player to sign in.' })
      return
    }
    nav('/', { replace: true })
  }, [session, profile, loading, tab, nav])

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ err: true, text: error.message })
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setMsg({ err: true, text: error.message.includes('Database error') ? 'This email is not registered with the team. Ask an admin to add you.' : error.message })
      else if (!data.session) setMsg({ err: false, text: 'Account created. Check your email to confirm, then sign in.' })
    }
    setBusy(false)
  }

  return (
    <div className="relative grid min-h-dvh md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <ThemeToggle className="absolute right-2 top-2 z-10 md:right-4 md:top-4" />
      <section className="relative overflow-hidden border-b border-line px-[22px] pb-8 pt-12 md:flex md:flex-col md:justify-end md:border-b-0 md:border-r md:p-12">
        <svg viewBox="0 0 500 470" aria-hidden className="pointer-events-none absolute -bottom-16 -right-10 w-[520px] max-w-none md:-right-[120px] md:-top-10 md:bottom-auto md:w-[760px]">
          <g fill="none" stroke="var(--color-courtline)" strokeWidth="2.5">
            <rect x="10" y="10" width="480" height="450" />
            <rect x="175" y="10" width="150" height="190" />
            <circle cx="250" cy="200" r="60" />
            <path d="M40 10 V70 A215 215 0 0 0 460 70 V10" />
            <path d="M190 460 A60 60 0 0 1 310 460" />
            <circle cx="250" cy="48" r="9" /><line x1="220" y1="34" x2="280" y2="34" />
          </g>
        </svg>
        <h1 className="display relative text-[clamp(64px,17vw,150px)] leading-[0.82]">
          CHRIST BYC<span className="block text-leather">BASKETBALL</span>
        </h1>
        <p className="relative mt-[18px] max-w-[30ch] text-[17px] text-muted">Team attendance. Sign in with the email the coaches added you with.</p>
        <HoopGame className="relative mt-10 hidden max-w-xl md:block" />
      </section>

      <section className="relative grid content-center px-[22px] pb-12 pt-7 md:p-12">
        <div className="mx-auto w-full max-w-[400px]">
          <h2 className="text-[26px] font-semibold">{mode === 'signin' ? 'Sign in' : 'Create your account'}</h2>
          <p className="mb-5 mt-1 text-muted">
            {mode === 'signin'
              ? tab === 'admin' ? 'For coaches and team admins.' : 'See your attendance and the team’s.'
              : `Use the email ${tab === 'admin' ? 'set up as an admin' : 'your admin added you with'}.`}
          </p>
          <Segmented label="Account type" className="mb-5 w-full grid-cols-2" value={tab}
            onChange={(t) => { setTab(t); setMsg(null) }}
            options={[['player', 'Player'], ['admin', 'Admin']]} />
          <form onSubmit={submit} className="grid gap-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pw">Password</label>
              <input id="pw" className="input" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {msg && <p role="alert" className={msg.err ? 'text-st-absent' : 'text-st-present'}>{msg.text}</p>}
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Please wait' : mode === 'signin' ? `Sign in as ${tab}` : 'Create account'}
            </button>
          </form>
          <p className="mt-5 text-[15px] text-muted">
            {mode === 'signin' ? 'First time here? ' : 'Already have an account? '}
            <button type="button" className="font-semibold text-leather underline-offset-4 hover:underline"
              onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMsg(null) }}>
              {mode === 'signin' ? 'Create your account' : 'Sign in'}
            </button>
          </p>
          <HoopGame className="mt-12 md:hidden" />
        </div>
      </section>
    </div>
  )
}
