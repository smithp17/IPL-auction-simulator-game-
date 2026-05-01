import { NextRequest, NextResponse } from 'next/server'
import { prisma, getFullSessionState } from '@/lib/db/ipl'
import { triggerAIBidding } from '@/lib/ai/bidder'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } })
  if (!session || session.status !== 'AUCTION') return NextResponse.json({ error: 'Not in auction' }, { status: 400 })
  if (!session.isPaused) return NextResponse.json({ ok: true, isPaused: false })

  const remaining = session.pausedRemainingMs ?? 15000
  const bidEndsAt = new Date(Date.now() + Math.max(remaining, 3000))
  await prisma.gameSession.update({
    where: { id: sessionId },
    data: { isPaused: false, pausedRemainingMs: null, bidEndsAt },
  })
  const state = await getFullSessionState(sessionId)
  global.io?.to(`session:${sessionId}`).emit('auction:resumed', state)
  global.io?.to(`session:${sessionId}`).emit('auction:state', state)
  triggerAIBidding(sessionId).catch(console.error)
  return NextResponse.json({ ok: true, isPaused: false, state })
}
