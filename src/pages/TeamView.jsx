import PageSkeleton from '../components/Skeleton'
import { useAuth } from '../lib/auth'
import { useTeamData } from '../lib/useTeamData'
import RosterCards, { SortControl } from '../components/RosterCards'
import { PageTitle, Segmented } from '../components/ui'
import Calendar from '../components/Calendar'
import { useState } from 'react'

export default function TeamView() {
  const { profile } = useAuth()
  const data = useTeamData()
  const [view, setView] = useState('roster')
  const [sort, setSort] = useState('pct')
  if (data.loading) return <PageSkeleton />
  const players = data.players.filter((p) => p.active)
  return (
    <div>
      <PageTitle sub={`${players.length} players, target ${data.threshold}%. Tap a player to see their card.`}
        aside={<Segmented label="View" value={view} onChange={setView} options={[['roster', 'Roster'], ['calendar', 'Calendar']]} />}>Team</PageTitle>
      {view === 'roster' ? (
        <>
          <div className="mb-4 flex justify-end"><SortControl value={sort} onChange={setSort} /></div>
          <RosterCards data={data} players={players} sort={sort} highlightId={profile.player_id} />
        </>
      ) : <Calendar {...data} highlightId={profile.player_id} />}
    </div>
  )
}
