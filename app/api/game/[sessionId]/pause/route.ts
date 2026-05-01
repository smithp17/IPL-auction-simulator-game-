import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/ipl'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } })
  if (!session || session.status !== 'AUCTION') return NextResponse.json({ error: 'Not in auction' }, { status: 400 })
  if (session.isPaused) return NextResponse.json({ ok: true, isPaused: true })

  const remainingMs = session.bidEndsAt ? Math.max(0, session.bidEndsAt.getTime() - Date.now()) : 15000
  await prisma.gameSession.update({
    where: { id: sessionId },
    data: { isPaused: true, pausedRemainingMs: Math.floor(remainingMs), bidEndsAt: null },
  })
  global.io?.to(`session:${sessionId}`).emit('auction:paused', { remainingMs })
  return NextResponse.json({ ok: true, isPaused: true })
}
