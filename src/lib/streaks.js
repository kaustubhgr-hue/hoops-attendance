import { chrono } from './stats'

// Present and Late keep a streak alive, Absent breaks it, Excused is skipped.
export function playerStreaks(player, sessions, attendance) {
  const mine = new Map(attendance.filter((a) => a.player_id === player.id).map((a) => [a.session_id, a.status]))
  const log = chrono(sessions).filter((s) => mine.has(s.id)).map((s) => ({ s, st: mine.get(s.id) }))
  let run = 0, best = 0
  for (const { st } of log) {
    if (st === 'excused') continue
    if (st === 'absent') run = 0
    else { run++; best = Math.max(best, run) }
  }
  return { current: run, best, log }
}

const attended = (st) => st === 'present' || st === 'late'
const rate = (items) => {
  const counted = items.filter((x) => x.st !== 'excused')
  return counted.length ? counted.filter((x) => attended(x.st)).length / counted.length : null
}

// Badges are earned from marked sessions only (not the earlier-season totals).
export function playerBadges(player, sessions, attendance, mostImprovedId) {
  const { current, best, log } = playerStreaks(player, sessions, attendance)
  const badges = []
  if (best >= 10) badges.push({ id: 'iron', icon: 'chain', title: `${best} in a row`, detail: 'Ten or more sessions without missing one.' })
  else if (best >= 5) badges.push({ id: 'streak', icon: 'chain', title: `${best} in a row`, detail: 'Five or more sessions without missing one.' })

  const months = new Map()
  for (const x of log) {
    const k = x.s.date.slice(0, 7)
    if (!months.has(k)) months.set(k, [])
    months.get(k).push(x)
  }
  for (const [k, items] of months) {
    const counted = items.filter((x) => x.st !== 'excused')
    if (counted.length >= 4 && counted.every((x) => attended(x.st))) {
      const name = new Date(k + '-01T00:00:00').toLocaleDateString(undefined, { month: 'long' })
      badges.push({ id: `perfect-${k}`, icon: 'calendar', title: `Perfect ${name}`, detail: `Made every session in ${name}.` })
    }
  }

  const matches = log.filter((x) => x.s.type === 'match' && x.st !== 'excused')
  if (matches.length >= 3 && matches.every((x) => attended(x.st))) {
    badges.push({ id: 'matchday', icon: 'whistle', title: 'Match-day regular', detail: `Present for all ${matches.length} matches.` })
  }

  const showed = log.filter((x) => attended(x.st))
  if (showed.length >= 10 && !showed.some((x) => x.st === 'late')) {
    badges.push({ id: 'ontime', icon: 'clock', title: 'Never late', detail: `On time for all ${showed.length} sessions attended.` })
  }

  if (player.id === mostImprovedId) badges.push({ id: 'improved', icon: 'arrow', title: 'Most improved', detail: 'Biggest jump in attendance over the last 8 sessions.' })
  return { current, best, badges }
}

// One player: biggest rise from earlier sessions to the last 8, at least 10 points.
export function mostImproved(players, sessions, attendance) {
  let bestId = null, bestGain = 0.1
  for (const p of players) {
    const { log } = playerStreaks(p, sessions, attendance)
    if (log.length < 12) continue
    const before = rate(log.slice(0, -8)), recent = rate(log.slice(-8))
    if (before === null || recent === null) continue
    if (recent - before >= bestGain) { bestGain = recent - before; bestId = p.id }
  }
  return bestId
}
