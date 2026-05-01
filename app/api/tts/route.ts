import { NextRequest, NextResponse } from 'next/server'

// ElevenLabs voice: "Adam" — clear, professional, British-inflected English
const VOICE_ID = 'pNInz6obpgDQGcFmaJgB'
const MODEL    = 'eleven_turbo_v2_5'

export async function GET(req: NextRequest) {
  const text   = req.nextUrl.searchParams.get('text')?.slice(0, 300)
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!text)   return new NextResponse('missing text', { status: 400 })
  if (!apiKey) return new NextResponse('no key configured', { status: 503 })

  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`, {
      method: 'POST',
      headers: {
        'xi-api-key':   apiKey,
        'Content-Type': 'application/json',
        'Accept':       'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: MODEL,
        voice_settings: { stability: 0.45, similarity_boost: 0.80, style: 0.35, use_speaker_boost: true },
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return new NextResponse(null, { status: res.status })
    const audio = await res.arrayBuffer()
    return new NextResponse(audio, {
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }
}
