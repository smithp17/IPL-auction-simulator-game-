import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/ipl'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params

  const teams = await prisma.gameTeam.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'asc' },
  })

  const squads = await Promise.all(teams.map(async team => {
    const players = await prisma.sessionPlayer.findMany({
      where: { sessionId, teamId: team.id, status: 'SOLD' },
      include: { player: true },
      orderBy: { soldPrice: 'desc' },
    })
    return {
      team: {
        id: team.id,
        name: team.name,
        shortName: team.shortName,
        color: team.color,
        isUserTeam: team.isUserTeam,
        budget: team.budget,
        spent: team.spent,
        remaining: team.budget - team.spent,
      },
      players: players.map(sp => ({
        id: sp.id,
        soldPrice: sp.soldPrice,
        player: sp.player,
      })),
    }
  }))

  return NextResponse.json({ squads })
}
