import { NextRequest, NextResponse } from 'next/server'
import { createGameSession } from '@/lib/db/ipl'

export async function POST(req: NextRequest) {
  const { teamName, shortName, color } = await req.json()
  if (!teamName?.trim() || !shortName?.trim()) {
    return NextResponse.json({ error: 'Team name and short name required' }, { status: 400 })
  }
  const sessionId = await createGameSession({ name: teamName.trim(), shortName: shortName.trim(), color: color || '#FF6B35' })
  return NextResponse.json({ sessionId })
}
