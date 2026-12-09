import { playerStats, chrono } from './stats'
import { playerStreaks } from './streaks'
import { addDays } from './dates'

const attended = (st) => st === 'present' || st === 'late'

// Everything the weekly report shows, for the Monday-Sunday week starting `from`.
export function weekReport({ players, sessions, attendance, threshold }, from) {
  const to = addDays(from, 6)
  const week = chrono(sessions).filter((s) => s.date >= from && s.date <= to)
  const ids = new Set(week.map((s) => s.id))
  const active = players.filter((p) => p.active)

  const bySession = week.map((s) => {
    const marks = attendance.filter((a) => a.session_id === s.id)
    const counted = marks.filter((a) => a.status !== 'excused')
    const came = counted.filter((a) => attended(a.status)).length
    return {
      session: s, came, counted: counted.length,
      pct: counted.length ? Math.round((came / counted.length) * 100) : null,
      late: marks.filter((a) => a.status === 'late').length,
      absent: marks.filter((a) => a.status === 'absent').length,
      excused: marks.filter((a) => a.status === 'excused').length,
    }
  })

  const rows = active.map((p) => {
    const mine = attendance.filter((a) => a.player_id === p.id && ids.has(a.session_id))
    const counted = mine.filter((a) => a.status !== 'excused')
    const came = counted.filter((a) => attended(a.status)).length
    const statuses = week.map((s) => mine.find((a) => a.session_id === s.id)?.status ?? null)
    const all = playerStats(p, sessions, attendance)
    return {
      player: p, statuses, came, counted: counted.length,
      weekPct: counted.length ? Math.round((came / counted.length) * 100) : null,
      overallPct: all.overallPct, streak: playerStreaks(p, sessions, attendance).current,
    }
  })

  const totalCame = bySession.reduce((n, s) => n + s.came, 0)
  const totalCounted = bySession.reduce((n, s) => n + s.counted, 0)
  return {
    from, to, week, bySession, rows,
    avg: totalCounted ? Math.round((totalCame / totalCounted) * 100) : null,
    perfect: rows.filter((r) => r.counted > 0 && r.came === r.counted),
    missed: rows.filter((r) => r.counted > 0 && r.weekPct < threshold).sort((a, b) => a.weekPct - b.weekPct),
    below: rows.filter((r) => r.overallPct !== null && r.overallPct < threshold).sort((a, b) => a.overallPct - b.overallPct),
  }
}
