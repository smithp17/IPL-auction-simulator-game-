import { NextRequest, NextResponse } from 'next/server'
import { placeBid, getFullSessionState, getSessionTeams } from '@/lib/db/ipl'
import { getBidIncrement } from '@/lib/ai/gemini'
import { triggerAIBidding } from '@/lib/ai/bidder'

export async function POST(req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  const { currentBid } = await req.json()

  const teams = await getSessionTeams(sessionId)
  const userTeam = teams.find(t => t.isUserTeam)
  if (!userTeam) return NextResponse.json({ error: 'Team not found' }, { status: 404 })

  const bidAmount = parseFloat((currentBid + getBidIncrement(currentBid)).toFixed(2))
  if (bidAmount > userTeam.budget - userTeam.spent) {
    return NextResponse.json({ error: 'Insufficient budget' }, { status: 400 })
  }

  await placeBid(sessionId, userTeam.id, bidAmount, false)

  const state = await getFullSessionState(sessionId)
  global.io?.to(`session:${sessionId}`).emit('auction:bid', {
    teamId: userTeam.id, teamName: userTeam.name, teamShort: userTeam.shortName,
    teamColor: userTeam.color, amount: bidAmount, isAI: false,
  })
  global.io?.to(`session:${sessionId}`).emit('auction:state', state)

  // Wait 3.5 s before AI teams respond — gives user time to see their bid register
  setTimeout(() => { triggerAIBidding(sessionId).catch(console.error) }, 3500)

  return NextResponse.json({ ok: true, bidAmount })
}
