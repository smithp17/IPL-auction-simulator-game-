import SquadView from '@/components/game/SquadView'

export default async function SquadPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  return <SquadView sessionId={sessionId} />
}
