import PageSkeleton from '../components/Skeleton'
import { useAuth } from '../lib/auth'
import { useTeamData } from '../lib/useTeamData'
import TeamTable, { useTeamStats } from '../components/TeamTable'
import { PageTitle, Segmented } from '../components/ui'
import Calendar from '../components/Calendar'
import { useState } from 'react'

export default function TeamView() {
  const { profile } = useAuth()
  const data = useTeamData()
  const [view, setView] = useState('table')
  const rows = useTeamStats({ ...data, players: data.players.filter((p) => p.active) })
  if (data.loading) return <PageSkeleton />
  return (
    <div>
      <PageTitle aside={<Segmented value={view} onChange={setView} options={[['table', 'Roster'], ['calendar', 'Calendar']]} />}>Team</PageTitle>
      {view === 'table'
        ? <TeamTable rows={rows} threshold={data.threshold} highlightId={profile.player_id} sessions={data.sessions} attendance={data.attendance} />
        : <Calendar {...data} highlightId={profile.player_id} />}
    </div>
  )
}
