import { NextRequest, NextResponse } from 'next/server'
import { getFullSessionState } from '@/lib/db/ipl'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  const state = await getFullSessionState(sessionId)
  if (!state) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
  return NextResponse.json(state)
}
