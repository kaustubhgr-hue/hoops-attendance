import PageSkeleton from '../components/Skeleton'
import { useAuth } from '../lib/auth'
import { useTeamData } from '../lib/useTeamData'
import PlayerCard from '../components/PlayerCard'
import HoopGame from '../components/HoopGame'

export default function MyAttendance() {
  const { profile } = useAuth()
  const data = useTeamData()
  if (data.loading) return <PageSkeleton />
  const me = data.players.find((p) => p.id === profile.player_id)
  if (!me) return <p className="text-muted">Your player profile isn’t linked yet. Ask an admin to check your email on the roster.</p>
  return (
    <div className="space-y-10">
      <PlayerCard player={me} data={data} self />
      <HoopGame className="max-w-xl" />
    </div>
  )
}
