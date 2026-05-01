import { NextRequest, NextResponse } from 'next/server'
import { prisma, sellCurrentPlayer, getFullSessionState } from '@/lib/db/ipl'
import { triggerAIBidding } from '@/lib/ai/bidder'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params

  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } })
  if (!session) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (session.isPaused) return NextResponse.json({ error: 'Auction is paused' }, { status: 400 })

  const now = new Date()
  if (session.bidEndsAt && session.bidEndsAt > now) {
    const msLeft = session.bidEndsAt.getTime() - now.getTime()
    if (msLeft > 2000) {
      return NextResponse.json({ error: 'Timer still running', msLeft }, { status: 400 })
    }
  }

  // Capture the current player info before selling
  const activeBefore = await prisma.sessionPlayer.findFirst({
    where: { sessionId, status: 'ACTIVE' },
    include: { player: true },
  })
  const winnerTeamId = session.currentBidderTeamId
  const soldForAmount = session.currentBid

  const nextPlayer = await sellCurrentPlayer(sessionId)
  const state = await getFullSessionState(sessionId)

  // Emit specific sold/unsold event so clients can trigger voice
  if (activeBefore) {
    if (winnerTeamId) {
      const winnerTeam = state?.teams.find(t => t.id === winnerTeamId)
      global.io?.to(`session:${sessionId}`).emit('player:sold', {
        playerName: activeBefore.player.name,
        teamName: winnerTeam?.name ?? 'Unknown Team',
        teamColor: winnerTeam?.color ?? '#fff',
        amount: soldForAmount,
      })
    } else {
      global.io?.to(`session:${sessionId}`).emit('player:unsold', {
        playerName: activeBefore.player.name,
      })
    }
  }

  global.io?.to(`session:${sessionId}`).emit('auction:state', state)

  if (!nextPlayer) {
    global.io?.to(`session:${sessionId}`).emit('auction:ended', state)
    return NextResponse.json({ ok: true, ended: true, state })
  }

  triggerAIBidding(sessionId).catch(console.error)
  return NextResponse.json({ ok: true, ended: false, state })
}
