import AuctionRoom from '@/components/game/AuctionRoom'

export default async function GamePage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  return <AuctionRoom sessionId={sessionId} />
}
