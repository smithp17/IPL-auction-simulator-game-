import { NextRequest, NextResponse } from 'next/server'

// Proxy player images to bypass CDN hotlink restrictions
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id || !/^\d+$/.test(id)) return new NextResponse('bad id', { status: 400 })

  const url = `https://img1.hscicdn.com/image/upload/f_auto,t_ds_square_w_160/lsci/db/PICTURES/CMS/${id}/${id}.jpg`
  try {
    const res = await fetch(url, {
      headers: { 'Referer': 'https://www.espncricinfo.com/', 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return new NextResponse(null, { status: 404 })
    const buf = await res.arrayBuffer()
    return new NextResponse(buf, {
      headers: {
        'Content-Type': res.headers.get('content-type') || 'image/jpeg',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }
}
