import { prisma } from '@/lib/db/ipl'
import { getAIBidDecision, getBidIncrement, TIER_PRICE_CAP, BUDGET_RESERVE_CR } from '@/lib/ai/gemini'
import type { SquadPlan } from '@/lib/ai/architect'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
const rand  = (lo: number, hi: number) => Math.floor(Math.random() * (hi - lo) + lo)

// Max teams that can bid in a single round (keeps it realistic)
const MAX_BIDDERS_PER_ROUND = 3

export async function triggerAIBidding(sessionId: string) {
  await delay(rand(300, 700))  // bid route already waited 3.5 s; small stagger only

  // Max 2 rounds of AI bidding per player — prevents endless wars
  for (let round = 0; round < 2; round++) {
    const session = await prisma.gameSession.findUnique({ where: { id: sessionId } })
    if (!session || session.status !== 'AUCTION') return
    if (session.isPaused) return   // respect pause
    if (session.bidEndsAt && new Date() > session.bidEndsAt) return

    const activePlayer = await prisma.sessionPlayer.findFirst({
      where: { sessionId, status: 'ACTIVE' },
      include: { player: true },
    })
    if (!activePlayer) return

    // Hard stop: if current bid already at or past tier ceiling, nobody bids
    const tierCap = TIER_PRICE_CAP[activePlayer.player.tier] ?? 2
    if (session.currentBid >= tierCap) return

    const totalPlayers = await prisma.sessionPlayer.count({ where: { sessionId } })
    const processed   = await prisma.sessionPlayer.count({
      where: { sessionId, status: { in: ['SOLD', 'UNSOLD'] } },
    })

    // Fetch AI teams that are NOT currently leading and have budget headroom
    const nextBid = parseFloat((session.currentBid + getBidIncrement(session.currentBid)).toFixed(2))
    const aiTeams = await prisma.gameTeam.findMany({
      where: {
        sessionId,
        isUserTeam: false,
        id: { not: session.currentBidderTeamId ?? undefined },
      },
      include: {
        players: { where: { status: 'SOLD' }, include: { player: true } },
      },
    })

    // Filter: only teams with enough budget (nextBid + reserve)
    const eligible = aiTeams.filter(t => {
      const remaining = t.budget - t.spent
      const playersLeft = totalPlayers - processed
      const reserve = Math.min(BUDGET_RESERVE_CR, playersLeft * 0.4)
      return nextBid + reserve <= remaining && nextBid <= tierCap
    })

    if (eligible.length === 0) break

    // Shuffle and cap how many teams evaluate this round
    const shuffled = eligible.sort(() => Math.random() - 0.5).slice(0, MAX_BIDDERS_PER_ROUND)

    // Ask Gemini for each team (parallel)
    const decisions = await Promise.all(shuffled.map(async team => {
      const squadRoles = team.players.map(sp => sp.player.role)
      try {
        const d = await getAIBidDecision({
          teamName: team.name,
          personality: team.personality ?? '',
          budget: team.budget,
          spent: team.spent,
          squadRoles,
          player: activePlayer.player,
          currentBid: session.currentBid,
          playerIndex: processed + 1,
          totalPlayers,
          squadPlan: (team.squadPlan as SquadPlan | null) ?? null,
        })
        return { team, d }
      } catch {
        return null
      }
    }))

    const bidders = decisions.filter((x): x is NonNullable<typeof x> => x !== null && x.d.decision === 'BID')
    if (bidders.length === 0) break

    // Place bids sequentially with human-like delays
    let anyPlaced = false
    for (const { team, d } of bidders) {
      await delay(rand(3500, 5500))

      // Re-read fresh state
      const fresh = await prisma.gameSession.findUnique({ where: { id: sessionId } })
      if (!fresh || fresh.status !== 'AUCTION') return
      if (fresh.bidEndsAt && new Date() > fresh.bidEndsAt) return
      if (fresh.currentBidderTeamId === team.id) continue

      const raise = parseFloat((fresh.currentBid + getBidIncrement(fresh.currentBid)).toFixed(2))
      const rem   = team.budget - team.spent
      const playersLeft = totalPlayers - processed
      const reserve = Math.min(BUDGET_RESERVE_CR, playersLeft * 0.4)

      // Final safety checks before placing
      if (raise > tierCap)      continue
      if (raise + reserve > rem) continue

      // Emit "thinking" then place bid
      global.io?.to(`session:${sessionId}`).emit('ai:thinking', {
        teamId: team.id, teamName: team.name, teamShort: team.shortName, teamColor: team.color,
      })
      await delay(rand(1200, 2200))

      try {
        const bidEndsAt = new Date(Date.now() + 20000)
        await prisma.bidHistory.create({
          data: { sessionId, sessionPlayerId: activePlayer.id, teamId: team.id, amount: raise, isAI: true, aiReasoning: d.reasoning },
        })
        await prisma.gameSession.update({
          where: { id: sessionId },
          data: { currentBid: raise, currentBidderTeamId: team.id, bidEndsAt },
        })

        const state = await import('@/lib/db/ipl').then(m => m.getFullSessionState(sessionId))
        global.io?.to(`session:${sessionId}`).emit('auction:bid', {
          teamId: team.id, teamName: team.name, teamShort: team.shortName,
          teamColor: team.color, amount: raise, isAI: true, reasoning: d.reasoning,
        })
        global.io?.to(`session:${sessionId}`).emit('auction:state', state)
        anyPlaced = true
      } catch { /* concurrent write – skip */ }
    }

    if (!anyPlaced) break
    await delay(rand(2500, 4000))
  }
}
