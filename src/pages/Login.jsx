import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Court from '../components/Court'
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
    <div className="relative grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <ThemeToggle className="absolute right-2 top-2 z-10 md:right-4 md:top-4" />
      <section className="pebble relative overflow-hidden border-b border-line px-6 pb-8 pt-10 md:border-b-0 md:border-r md:p-12">
        <Court className="pointer-events-none absolute -right-16 -top-6 w-[130%] max-w-none opacity-60 md:hidden" />
        <div className="relative">
          <h1 className="display text-[clamp(3.5rem,13vw,7.5rem)] leading-[0.85] tracking-wide">
            CHRIST BYC<br /><span className="text-leather">BASKETBALL</span>
          </h1>
          <p className="mt-4 max-w-xs text-lg text-muted">Practice and match attendance for the squad.</p>
        </div>
        <HoopGame className="relative mt-10 hidden max-w-xl md:block" />
      </section>

      <section className="relative flex items-start justify-center px-6 py-10 md:items-center">
        <div className="w-full max-w-sm">
          <Segmented className="mb-6 w-full grid-cols-2" value={tab}
            onChange={(t) => { setTab(t); setMsg(null) }}
            options={[['player', 'Player'], ['admin', 'Admin']]} />
          <h2 className="text-xl font-semibold">{mode === 'signin' ? 'Sign in' : 'Create your account'}</h2>
          <p className="mb-5 mt-1 text-muted">
            {mode === 'signin'
              ? tab === 'admin' ? 'For coaches and team admins.' : 'See your attendance and the team’s.'
              : `Use the email ${tab === 'admin' ? 'set up as an admin' : 'your admin added you with'}.`}
          </p>
          <form onSubmit={submit} className="space-y-4">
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
              {busy ? 'Please wait' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <p className="mt-5 text-muted">
            {mode === 'signin' ? 'First time here? ' : 'Already have an account? '}
            <button type="button" className="font-semibold text-chalk underline decoration-leather underline-offset-4"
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
