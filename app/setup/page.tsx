'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AI_TEAMS } from '@/lib/ipl/data'
import { IPL_LOGO } from '@/lib/ipl/images'
import Link from 'next/link'

const COLORS = [
  '#E63946','#2563EB','#FF6B00','#00C07A','#7C3AED',
  '#FFB800','#0891B2','#DB2777','#65A30D','#EC1C24',
]

export default function SetupPage() {
  const router = useRouter()
  const [name, setName]     = useState('')
  const [short, setShort]   = useState('')
  const [color, setColor]   = useState('#E63946')
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')
  const [logoErr, setLogoErr] = useState(false)

  async function start() {
    if (!name.trim() || !short.trim()) { setError('Enter team name and code'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/game/setup', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ teamName:name.trim(), shortName:short.trim().toUpperCase(), color }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      localStorage.setItem('iplSessionId', d.sessionId)
      router.push(`/game/${d.sessionId}`)
    } catch (e:unknown) { setError(e instanceof Error ? e.message : 'Error'); setLoading(false) }
  }

  return (
    <div className="min-h-screen" style={{background:'var(--bg)'}}>
      <nav className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b"
        style={{background:'var(--bg-card)', borderColor:'var(--border)', boxShadow:'var(--shadow-sm)'}}>
        <Link href="/">
          {!logoErr
            ? <img src={IPL_LOGO} alt="IPL" className="h-9 object-contain" onError={()=>setLogoErr(true)}/>
            : <span style={{fontFamily:'var(--font-display)',fontWeight:700,color:'var(--gold)',fontSize:'1.1rem'}}>IPL AUCTION</span>}
        </Link>
        <Link href="/" className="text-sm font-medium hover:opacity-70 transition-opacity" style={{color:'var(--text-2)'}}>
          ← Back
        </Link>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 style={{fontFamily:'var(--font-display)',fontSize:'2.2rem',fontWeight:700,color:'var(--navy)',letterSpacing:'0.02em',textTransform:'uppercase'}}>
            Create Your Franchise
          </h1>
          <p className="mt-1 text-sm" style={{color:'var(--text-2)'}}>Name your team and enter the auction hall with ₹100 Crore</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Builder */}
          <div className="rounded-2xl p-6" style={{background:'var(--bg-card)', boxShadow:'var(--shadow)', border:'1px solid var(--border)'}}>
            <p className="text-xs font-bold uppercase tracking-widest mb-5" style={{color:'var(--orange)'}}>Your Franchise</p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{color:'var(--text-2)'}}>Franchise Name</label>
                <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Gujarat Titans"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none transition-all"
                  style={{background:'var(--bg-raised)', border:'1.5px solid var(--border-md)', color:'var(--navy)'}}
                  onFocus={e=>(e.target.style.borderColor='var(--orange)')}
                  onBlur={e=>(e.target.style.borderColor='var(--border-md)')}/>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{color:'var(--text-2)'}}>
                  Team Code <span style={{color:'var(--text-3)',fontWeight:400}}>(2–4 chars)</span>
                </label>
                <input value={short} onChange={e=>setShort(e.target.value.toUpperCase().slice(0,4))} placeholder="GT"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none transition-all font-mono"
                  style={{background:'var(--bg-raised)', border:'1.5px solid var(--border-md)', color:'var(--navy)'}}
                  onFocus={e=>(e.target.style.borderColor='var(--orange)')}
                  onBlur={e=>(e.target.style.borderColor='var(--border-md)')}/>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2.5" style={{color:'var(--text-2)'}}>Brand Colour</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c=>(
                    <button key={c} onClick={()=>setColor(c)}
                      className="w-8 h-8 rounded-lg transition-all hover:scale-110"
                      style={{background:c, outline:color===c?'2.5px solid '+c:'none', outlineOffset:'3px', boxShadow:color===c?`0 0 0 4px rgba(255,255,255,0.1), 0 0 0 6px ${c}`:undefined}}/>
                  ))}
                </div>
              </div>

              {/* Preview */}
              {(name||short) && (
                <div className="rounded-xl p-4 mt-2" style={{background:color+'12', border:`1.5px solid ${color}35`}}>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm text-white flex-shrink-0"
                      style={{background:color, fontFamily:'var(--font-display)', fontSize:'0.85rem', letterSpacing:'0.05em'}}>
                      {short||'??'}
                    </div>
                    <div>
                      <p className="font-bold text-sm" style={{color:'var(--navy)'}}>{name||'Your Franchise'}</p>
                      <p className="text-xs mt-0.5" style={{color:'var(--text-2)'}}>₹100 Crore · 10 teams · 150+ players</p>
                    </div>
                  </div>
                </div>
              )}

              {error && <p className="text-sm rounded-lg px-3 py-2" style={{background:'rgba(255,69,69,0.10)',color:'#FF4545'}}>{error}</p>}

              <button onClick={start} disabled={loading||!name.trim()||!short.trim()}
                className="w-full py-3.5 rounded-xl font-bold text-sm text-white transition-all hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wide"
                style={{background:'var(--orange)', boxShadow:'0 4px 20px rgba(255,107,0,0.35)', fontFamily:'var(--font-display)', fontSize:'1rem'}}>
                {loading ? 'Preparing Auction…' : 'Enter the Auction Hall →'}
              </button>
            </div>
          </div>

          {/* Opponents */}
          <div className="rounded-2xl p-6" style={{background:'var(--bg-card)', boxShadow:'var(--shadow)', border:'1px solid var(--border)'}}>
            <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{color:'var(--orange)'}}>Your Opponents</p>
            <p className="text-xs mb-4" style={{color:'var(--text-3)'}}>9 AI franchises powered by Google Gemini</p>
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {AI_TEAMS.map(t=>(
                <div key={t.shortName} className="flex items-center gap-3 p-3 rounded-xl"
                  style={{background:t.color+'10', border:`1px solid ${t.color}25`}}>
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0"
                    style={{background:t.color+'20', border:`1.5px solid ${t.color}40`}}>
                    <img src={t.logoUrl} alt={t.shortName} className="w-6 h-6 object-contain"
                      onError={e=>{(e.target as HTMLImageElement).style.display='none'}}/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{color:'var(--navy)'}}>{t.name}</p>
                    <p className="text-xs truncate" style={{color:'var(--text-2)'}}>{t.strategyDesc}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0"
                    style={{
                      background: t.budgetStyle==='aggressive'?'rgba(255,69,69,0.15)':t.budgetStyle==='conservative'?'rgba(0,192,122,0.12)':'rgba(68,136,255,0.12)',
                      color: t.budgetStyle==='aggressive'?'#FF4545':t.budgetStyle==='conservative'?'#00C07A':'#4488FF',
                    }}>
                    {t.budgetStyle}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
