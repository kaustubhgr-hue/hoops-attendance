export const STATUSES = ['present', 'late', 'absent', 'excused']
export const STATUS_LABEL = { present: 'Present', late: 'Late', absent: 'Absent', excused: 'Excused' }
export const STATUS_VAR = {
  present: 'var(--color-st-present)',
  late: 'var(--color-st-late)',
  absent: 'var(--color-st-absent)',
  excused: 'var(--color-st-excused)',
}

const counts = (attended = 0, total = 0) => ({ attended, total })
const pct = (c) => (c.total ? Math.round((c.attended / c.total) * 100) : null)

// Present and Late count as attended. Excused is left out of the total.
export function playerStats(player, sessions, attendance) {
  const typeOf = Object.fromEntries(sessions.map((s) => [s.id, s.type]))
  const practice = counts(), match = counts()
  const tally = { present: 0, late: 0, absent: 0, excused: 0 }
  for (const a of attendance) {
    if (a.player_id !== player.id || !typeOf[a.session_id]) continue
    tally[a.status]++
    if (a.status === 'excused') continue
    const bucket = typeOf[a.session_id] === 'match' ? match : practice
    bucket.total++
    if (a.status !== 'absent') bucket.attended++
  }
  const prior = counts(player.prior_attended, player.prior_total)
  const overall = counts(
    prior.attended + practice.attended + match.attended,
    prior.total + practice.total + match.total,
  )
  return {
    tally, prior, practice, match, overall,
    practicePct: pct(practice), matchPct: pct(match), overallPct: pct(overall),
  }
}

export const fmtPct = (p) => (p === null ? '—' : `${p}%`)
export const fmtDate = (d) =>
  new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export const chrono = (sessions) => [...sessions].sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type))

// Share of marked players who attended each session (Excused left out).
export function turnoutBySession(sessions, attendance) {
  return chrono(sessions).map((s) => {
    const marks = attendance.filter((a) => a.session_id === s.id && a.status !== 'excused')
    const attended = marks.filter((a) => a.status !== 'absent').length
    return { session: s, attended, total: marks.length, pct: marks.length ? Math.round((attended / marks.length) * 100) : null }
  })
}

// Running overall % for one player after each session they were marked in.
export function playerProgress(player, sessions, attendance) {
  const mine = new Map(attendance.filter((a) => a.player_id === player.id).map((a) => [a.session_id, a.status]))
  let attended = player.prior_attended, total = player.prior_total
  const points = []
  for (const s of chrono(sessions)) {
    const st = mine.get(s.id)
    if (!st) continue
    if (st !== 'excused') { total++; if (st !== 'absent') attended++ }
    points.push({ session: s, status: st, pct: total ? Math.round((attended / total) * 100) : null })
  }
  return points
}

export const shortDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
