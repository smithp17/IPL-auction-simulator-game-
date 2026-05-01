import { NextRequest, NextResponse } from 'next/server'
import { startAuction, getFullSessionState } from '@/lib/db/ipl'
import { triggerAIBidding } from '@/lib/ai/bidder'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  const result = await startAuction(sessionId)
  if (!result) return NextResponse.json({ error: 'Could not start auction' }, { status: 400 })

  const state = await getFullSessionState(sessionId)
  global.io?.to(`session:${sessionId}`).emit('auction:state', state)
  triggerAIBidding(sessionId).catch(console.error)

  return NextResponse.json({ ok: true, state })
}
