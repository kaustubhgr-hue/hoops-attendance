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
    <div className="relative min-h-dvh md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <ThemeToggle className="absolute right-2 top-[calc(0.5rem+env(safe-area-inset-top))] z-10 md:right-4 md:top-4" />
      {/* Half a court from above: on phones the three-point arc closes around the team name. */}
      <section className="relative grid h-[318px] place-items-center overflow-hidden md:h-auto md:min-h-dvh md:content-end md:gap-12 md:bg-panel md:p-12">
        <svg viewBox="0 0 500 330" aria-hidden className="pointer-events-none absolute left-1/2 top-0 w-[540px] max-w-none -translate-x-1/2 md:w-full">
          <g className="courtline">
            <path d="M175 0 V190 H325 V0" />
            <path d="M190 190 A60 60 0 0 0 310 190" />
            <path d="M190 190 A60 60 0 0 1 310 190" strokeDasharray="9 9" />
            <path d="M35 0 V70 A215 215 0 0 0 465 70 V0" />
            <path d="M210 40 V48 A40 40 0 0 0 290 48 V40" />
            <path d="M220 36 H280" />
          </g>
          <circle cx="250" cy="47" r="9" fill="none" stroke="var(--color-leather)" strokeWidth="2.5" />
        </svg>
        <h1 className="display relative pt-8 text-center text-[clamp(60px,18vw,76px)] leading-[0.84] md:pt-0 md:text-[clamp(64px,min(9.4vw,14.5vh),140px)]">
          CHRIST BYC<span className="block text-leather">BASKETBALL</span>
        </h1>
        <HoopGame className="relative hidden w-full max-w-md md:block" />
      </section>

      <section className="grid content-center px-5 pb-14 pt-4 md:p-12">
        <div className="mx-auto w-full max-w-[380px]">
          <h2 className="text-[28px] font-semibold tracking-[-0.025em]">{mode === 'signin' ? 'Sign in' : 'Create your account'}</h2>
          <p className="mb-6 mt-1 text-muted">
            {mode === 'signin'
              ? tab === 'admin' ? 'For coaches and team admins.' : 'See your attendance and the team’s.'
              : `Use the email ${tab === 'admin' ? 'set up as an admin' : 'your admin added you with'}.`}
          </p>
          <Segmented label="Account type" className="mb-5 w-full" value={tab}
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
            {msg && <p role="alert" className={msg.err ? 'text-st-absent' : 'font-medium'}>{msg.text}</p>}
            <button className="btn-primary min-h-12 w-full" disabled={busy}>
              {busy ? 'Please wait' : mode === 'signin' ? `Sign in as ${tab}` : 'Create account'}
            </button>
          </form>
          <p className="mt-5 text-[15px] text-muted">
            {mode === 'signin' ? 'First time here? ' : 'Already have an account? '}
            <button type="button" className="font-semibold text-chalk underline decoration-leather decoration-2 underline-offset-4"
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
