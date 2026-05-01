import { PrismaClient } from '@prisma/client'
import { IPL_PLAYERS, AI_TEAMS } from '../ipl/data'
import { generateSquadPlan } from '../ai/architect'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }
export const prisma = globalForPrisma.prisma || new PrismaClient()
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export async function ensurePlayersSeeded() {
  const count = await prisma.iPLPlayer.count()
  if (count >= IPL_PLAYERS.length) return
  // skipDuplicates avoids FK violations from existing sessions referencing old players
  await prisma.iPLPlayer.createMany({ data: IPL_PLAYERS, skipDuplicates: true })
}

export async function createGameSession(userTeam: {
  name: string; shortName: string; color: string
}) {
  await ensurePlayersSeeded()

  const session = await prisma.gameSession.create({ data: { status: 'SETUP' } })

  await prisma.gameTeam.create({
    data: {
      sessionId: session.id,
      name: userTeam.name,
      shortName: userTeam.shortName.toUpperCase().slice(0, 4),
      color: userTeam.color,
      isUserTeam: true,
      budget: 100,
      spent: 0,
    },
  })

  for (const aiTeam of AI_TEAMS) {
    await prisma.gameTeam.create({
      data: {
        sessionId: session.id,
        name: aiTeam.name,
        shortName: aiTeam.shortName,
        color: aiTeam.color,
        isUserTeam: false,
        personality: aiTeam.personality,
        budget: 100,
        spent: 0,
      },
    })
  }

  const allPlayers = await prisma.iPLPlayer.findMany({ orderBy: [{ tier: 'asc' }] })
  const shuffled: typeof allPlayers = []
  for (let tier = 1; tier <= 4; tier++) {
    const tp = allPlayers.filter(p => p.tier === tier)
    for (let i = tp.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tp[i], tp[j]] = [tp[j], tp[i]]
    }
    shuffled.push(...tp)
  }

  await prisma.sessionPlayer.createMany({
    data: shuffled.map((p, idx) => ({
      sessionId: session.id,
      playerId: p.id,
      orderIndex: idx,
      status: 'PENDING',
    })),
  })

  return session.id
}

export async function getFullSessionState(sessionId: string) {
  const session = await prisma.gameSession.findUnique({
    where: { id: sessionId },
    include: {
      teams: {
        orderBy: { createdAt: 'asc' },
        include: {
          players: {
            where: { status: 'SOLD' },
            include: { player: { select: { isOverseas: true, role: true } } },
          },
        },
      },
      sessionPlayers: {
        where: { status: 'ACTIVE' },
        include: { player: true },
      },
    },
  })
  if (!session) return null

  const currentSP = session.sessionPlayers[0] ?? null

  // Only show bids for the currently active player — resets automatically when player changes
  const recentBids = await prisma.bidHistory.findMany({
    where: { sessionId, ...(currentSP ? { sessionPlayerId: currentSP.id } : {}) },
    include: { team: true },
    orderBy: { createdAt: 'desc' },
    take: 30,
  })

  const totalPlayers = await prisma.sessionPlayer.count({ where: { sessionId } })
  const soldCount = await prisma.sessionPlayer.count({ where: { sessionId, status: 'SOLD' } })
  const unsoldCount = await prisma.sessionPlayer.count({ where: { sessionId, status: 'UNSOLD' } })

  return {
    session: {
      id: session.id,
      status: session.status,
      isPaused: session.isPaused,
      currentPlayerIdx: session.currentPlayerIdx,
      bidEndsAt: session.bidEndsAt,
      totalPlayers,
      soldCount,
      unsoldCount,
    },
    currentPlayer: currentSP ? {
      id: currentSP.id,
      status: currentSP.status,
      soldPrice: currentSP.soldPrice,
      orderIndex: currentSP.orderIndex,
      player: currentSP.player,
    } : null,
    currentBid: session.currentBid,
    currentBidderTeamId: session.currentBidderTeamId,
    teams: session.teams.map(t => ({
      id: t.id,
      name: t.name,
      shortName: t.shortName,
      color: t.color,
      isUserTeam: t.isUserTeam,
      budget: t.budget,
      spent: t.spent,
      remaining: t.budget - t.spent,
      isCurrentBidder: t.id === session.currentBidderTeamId,
      playerCount: t.players.length,
      overseasCount: t.players.filter(sp => sp.player.isOverseas).length,
    })),
    recentBids: recentBids.map(b => ({
      id: b.id,
      teamId: b.teamId,
      teamName: b.team.name,
      teamShort: b.team.shortName,
      teamColor: b.team.color,
      amount: b.amount,
      isAI: b.isAI,
      reasoning: b.aiReasoning,
      timestamp: b.createdAt,
    })),
  }
}

export async function startAuction(sessionId: string) {
  const firstPlayer = await prisma.sessionPlayer.findFirst({
    where: { sessionId, status: 'PENDING' },
    orderBy: { orderIndex: 'asc' },
    include: { player: true },
  })
  if (!firstPlayer) return null

  const bidEndsAt = new Date(Date.now() + 20000)
  await prisma.sessionPlayer.update({ where: { id: firstPlayer.id }, data: { status: 'ACTIVE' } })
  await prisma.gameSession.update({
    where: { id: sessionId },
    data: { status: 'AUCTION', currentBid: firstPlayer.player.basePrice, currentBidderTeamId: null, bidEndsAt },
  })

  // Fire Squad Architect for all AI teams in the background — non-blocking
  // Plans are ready within ~10s; first AI bid happens after 3.5s+, so overlap is minimal
  planAllAITeams(sessionId).catch(e => console.error('[Architect] Background planning error:', e))

  return firstPlayer
}

async function planAllAITeams(sessionId: string) {
  const aiTeams = await prisma.gameTeam.findMany({
    where: { sessionId, isUserTeam: false },
  })
  const players = await prisma.iPLPlayer.findMany()

  // Run planning sequentially to avoid rate limit spikes on Groq
  for (const team of aiTeams) {
    const config = AI_TEAMS.find(t => t.shortName === team.shortName)
    if (!config) continue
    try {
      const plan = await generateSquadPlan(config, players as Parameters<typeof generateSquadPlan>[1], team.budget)
      await prisma.gameTeam.update({
        where: { id: team.id },
        data: { squadPlan: plan as object },
      })
    } catch (e) {
      console.error(`[Architect] Planning failed for ${team.name}:`, e)
    }
  }
  console.log(`[Architect] All ${aiTeams.length} AI teams have squad plans ready.`)
}

export async function placeBid(sessionId: string, teamId: string, amount: number, isAI: boolean, reasoning?: string) {
  // Serializable transaction prevents two bids with the same amount from both registering
  return await prisma.$transaction(async (tx) => {
    const session = await tx.gameSession.findUnique({ where: { id: sessionId } })
    if (!session || session.status !== 'AUCTION') throw new Error('Auction not active')
    if (session.isPaused) throw new Error('Auction is paused')
    // Strict greater-than to reject tie bids
    if (amount <= session.currentBid) throw new Error(`Bid ${amount} not above current ${session.currentBid}`)

    const activePlayer = await tx.sessionPlayer.findFirst({ where: { sessionId, status: 'ACTIVE' } })
    if (!activePlayer) throw new Error('No active player')

    const bidEndsAt = new Date(Date.now() + 15000)

    await tx.bidHistory.create({
      data: { sessionId, sessionPlayerId: activePlayer.id, teamId, amount, isAI, aiReasoning: reasoning ?? null },
    })

    // Optimistic lock — update only if nobody else changed currentBid between our read and write
    const updated = await tx.gameSession.updateMany({
      where: { id: sessionId, currentBid: session.currentBid },
      data: { currentBid: amount, currentBidderTeamId: teamId, bidEndsAt },
    })
    if (updated.count === 0) throw new Error('Concurrent bid — currentBid changed, retry')

    return { sessionPlayerId: activePlayer.id, amount, bidEndsAt }
  }, { isolationLevel: 'Serializable' })
}

export async function sellCurrentPlayer(sessionId: string) {
  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } })
  if (!session) return null

  const activePlayer = await prisma.sessionPlayer.findFirst({
    where: { sessionId, status: 'ACTIVE' },
    include: { player: true },
  })
  if (!activePlayer) return null

  if (session.currentBidderTeamId) {
    await prisma.sessionPlayer.update({
      where: { id: activePlayer.id },
      data: { status: 'SOLD', teamId: session.currentBidderTeamId, soldPrice: session.currentBid },
    })
    await prisma.gameTeam.update({
      where: { id: session.currentBidderTeamId },
      data: { spent: { increment: session.currentBid } },
    })
  } else {
    await prisma.sessionPlayer.update({ where: { id: activePlayer.id }, data: { status: 'UNSOLD' } })
  }

  const nextPlayer = await prisma.sessionPlayer.findFirst({
    where: { sessionId, status: 'PENDING' },
    orderBy: { orderIndex: 'asc' },
    include: { player: true },
  })

  if (!nextPlayer) {
    await prisma.gameSession.update({
      where: { id: sessionId },
      data: { status: 'ENDED', bidEndsAt: null, currentBidderTeamId: null },
    })
    return null
  }

  const bidEndsAt = new Date(Date.now() + 20000)
  await prisma.sessionPlayer.update({ where: { id: nextPlayer.id }, data: { status: 'ACTIVE' } })
  await prisma.gameSession.update({
    where: { id: sessionId },
    data: {
      currentPlayerIdx: { increment: 1 },
      currentBid: nextPlayer.player.basePrice,
      currentBidderTeamId: null,
      bidEndsAt,
    },
  })
  return nextPlayer
}

export async function getSessionTeams(sessionId: string) {
  return prisma.gameTeam.findMany({ where: { sessionId }, orderBy: { createdAt: 'asc' } })
}
