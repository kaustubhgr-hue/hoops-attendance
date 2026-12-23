import PageSkeleton from '../components/Skeleton'
import { useAuth } from '../lib/auth'
import { useTeamData } from '../lib/useTeamData'
import Squad, { SortControl } from '../components/Squad'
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
      <PageTitle sub={`The line across the jerseys is the ${data.threshold}% target.`}
        aside={<Segmented label="View" value={view} onChange={setView} options={[['roster', 'Squad'], ['calendar', 'Calendar']]} />}>Team</PageTitle>
      {view === 'roster' ? (
        <>
          <SortControl value={sort} onChange={setSort} className="mb-7 w-full sm:w-auto" />
          <Squad data={data} players={players} sort={sort} highlightId={profile.player_id} className="grid-cols-4 sm:grid-cols-6 lg:grid-cols-8" />
        </>
      ) : <Calendar {...data} highlightId={profile.player_id} />}
    </div>
  )
}
