import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [loaded, setLoaded] = useState({ userId: null, profile: null })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id ?? null
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      .then(({ data }) => { if (!cancelled) setLoaded({ userId, profile: data }) })
    return () => { cancelled = true }
  }, [userId])

  const loading = session === undefined || (userId && loaded.userId !== userId)
  const profile = userId && loaded.userId === userId ? loaded.profile : null

  return (
    <AuthCtx.Provider value={{ session, profile, loading, signOut: () => supabase.auth.signOut() }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
