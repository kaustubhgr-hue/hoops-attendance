import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from './supabase'

const Ctx = createContext(null)
const empty = { players: [], sessions: [], attendance: [], threshold: 75 }

// Loads the team once and shares it across pages. Each page change refreshes it
// quietly in the background, so switching tabs never waits on the network.
export function TeamDataProvider({ children }) {
  const [data, setData] = useState(empty)
  const [loaded, setLoaded] = useState(false)
  const [fetching, setFetching] = useState(0)
  const [error, setError] = useState(null)
  const location = useLocation()
  const inflight = useRef(null)

  const reload = useCallback(() => {
    if (inflight.current) return inflight.current
    setFetching((n) => n + 1)
    inflight.current = Promise.all([
      supabase.from('players').select('*').order('name'),
      supabase.from('sessions').select('*').order('date', { ascending: false }),
      supabase.from('attendance').select('*'),
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
    ]).then(([p, s, a, st]) => {
      const err = p.error || s.error || a.error || st.error
      setError(err ? err.message : null)
      if (!err) {
        setData({ players: p.data ?? [], sessions: s.data ?? [], attendance: a.data ?? [], threshold: st.data?.threshold ?? 75 })
        setLoaded(true)
      }
    }).finally(() => {
      inflight.current = null
      setFetching((n) => n - 1)
    })
    return inflight.current
  }, [])

  useEffect(() => { reload() }, [location.pathname, reload])

  return (
    <Ctx.Provider value={{ ...data, loading: !loaded, fetching: fetching > 0, error, reload }}>
      {children}
    </Ctx.Provider>
  )
}

export const useTeamData = () => useContext(Ctx)
