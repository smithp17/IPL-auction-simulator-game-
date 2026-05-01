import { NextRequest, NextResponse } from 'next/server'
import { generateAuctioneerLine } from '@/lib/ai/auctioneer'

export async function POST(req: NextRequest) {
  try {
    const event = await req.json()
    const line = await generateAuctioneerLine(event)
    return NextResponse.json({ line })
  } catch (e) {
    console.error('[Auctioneer] Groq error:', e)
    return NextResponse.json({ line: '' })
  }
}
