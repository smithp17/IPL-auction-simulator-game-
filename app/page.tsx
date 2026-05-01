'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { IPL_LOGO, TEAM_LOGOS } from '@/lib/ipl/images'

const TEAMS = [
  { s:'MI',  n:'Mumbai Indians',         color:'#004BA0' },
  { s:'CSK', n:'Chennai Super Kings',    color:'#FFCC00' },
  { s:'RCB', n:'Royal Challengers',      color:'#EC1C24' },
  { s:'KKR', n:'Kolkata Knight Riders',  color:'#3B1F8B' },
  { s:'DC',  n:'Delhi Capitals',         color:'#17479E' },
  { s:'RR',  n:'Rajasthan Royals',       color:'#EA1A85' },
  { s:'SRH', n:'Sunrisers Hyderabad',    color:'#E87722' },
  { s:'PBKS',n:'Punjab Kings',           color:'#C0003C' },
  { s:'LSG', n:'Lucknow Super Giants',   color:'#5E9E2F' },
]

function TeamChip({ s, n, color }: { s:string; n:string; color:string }) {
  const [err, setErr] = useState(false)
  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border hover:shadow-lg transition-all hover:-translate-y-0.5 cursor-default"
      style={{ borderColor: color+'40', background: color+'10', boxShadow:`0 2px 12px ${color}12` }}>
      <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0"
        style={{ background: color+'25', border:`1.5px solid ${color}40` }}>
        {!err && TEAM_LOGOS[s]
          ? <img src={TEAM_LOGOS[s]} alt={s} className="w-5 h-5 object-contain" onError={()=>setErr(true)}/>
          : <span className="font-bold text-[9px]" style={{color}}>{s}</span>}
      </div>
      <span className="text-sm font-semibold" style={{color:'var(--text-1)'}}>{n}</span>
      <span className="text-xs font-bold ml-auto" style={{color}}>{s}</span>
    </div>
  )
}

export default function Home() {
  const [last, setLast] = useState<string|null>(null)
  const [logoErr, setLogoErr] = useState(false)
  useEffect(()=>{ setLast(localStorage.getItem('iplSessionId')) },[])

  return (
    <div className="min-h-screen flex flex-col" style={{background:'var(--bg)'}}>
      {/* Nav */}
      <nav className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b"
        style={{background:'var(--bg-card)', borderColor:'var(--border)', boxShadow:'var(--shadow-sm)'}}>
        {logoErr
          ? <span className="font-bold tracking-widest text-lg" style={{color:'var(--gold)',fontFamily:'var(--font-display)'}}>IPL AUCTION</span>
          : <img src={IPL_LOGO} alt="IPL" className="h-9 object-contain" onError={()=>setLogoErr(true)}/>}
        <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full"
          style={{background:'rgba(255,107,0,0.12)', color:'var(--orange)', border:'1px solid rgba(255,107,0,0.25)'}}>
          <span className="w-1.5 h-1.5 rounded-full live-dot" style={{background:'var(--orange)'}}/>
          AI Powered · Google Gemini
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-20 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-full mb-8 uppercase tracking-widest"
          style={{background:'var(--gold-bg)', color:'var(--gold)', border:'1px solid rgba(255,184,0,0.25)'}}>
          <span className="live-dot w-1.5 h-1.5 rounded-full" style={{background:'var(--gold)'}}/>
          TATA IPL · MEGA AUCTION 2026
        </div>

        <h1 className="font-black tracking-tight mb-5 max-w-3xl uppercase"
          style={{fontFamily:'var(--font-display)', fontSize:'clamp(2.8rem,7vw,5.5rem)', lineHeight:1.0, color:'var(--navy)'}}>
          Own a Franchise.<br/>
          <span style={{color:'var(--orange)'}}>Build a Dynasty.</span>
        </h1>

        <p className="text-base mb-3 max-w-xl" style={{color:'var(--text-2)', lineHeight:1.7}}>
          You hold <strong style={{color:'var(--text-1)'}}>₹100 Crore</strong> and one seat at the auction table.
          Bid against <strong style={{color:'var(--text-1)'}}>9 AI-powered franchises</strong> — each driven by
          Google Gemini with a unique strategy.
        </p>
        <p className="text-sm mb-10" style={{color:'var(--text-3)'}}>
          150+ real players · live bidding wars · 15-second shot clock · voice commentary
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3 mb-14">
          <Link href="/setup"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl font-bold text-sm text-white transition-all hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] uppercase tracking-wide"
            style={{background:'var(--orange)', boxShadow:'0 4px 24px rgba(255,107,0,0.40)', fontFamily:'var(--font-display)', fontSize:'1rem'}}>
            Start Auction
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          {last && (
            <Link href={`/game/${last}`}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-sm transition-all hover:opacity-80"
              style={{background:'var(--bg-raised)', border:'1.5px solid var(--border-md)', color:'var(--text-1)', boxShadow:'var(--shadow-sm)'}}>
              Resume Last Session →
            </Link>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-12 max-w-md w-full">
          {[['150+','Players'],['9','AI Teams'],['₹100Cr','Budget'],['15s','Timer']].map(([n,l],i)=>(
            <div key={l} className={`rounded-2xl py-3.5 px-2 text-center anim-fade-up delay-${i+1}`}
              style={{background:'var(--bg-card)', boxShadow:'var(--shadow-sm)', border:'1px solid var(--border)'}}>
              <div className="font-black text-lg num" style={{color:'var(--orange)', fontFamily:'var(--font-display)'}}>{n}</div>
              <div className="text-xs mt-0.5 font-medium" style={{color:'var(--text-3)'}}>{l}</div>
            </div>
          ))}
        </div>

        {/* Team chips */}
        <div className="w-full max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{color:'var(--text-3)'}}>
            Your 9 AI opponents
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {TEAMS.map((t,i)=>(
              <div key={t.s} className={`anim-fade-up delay-${(i%4)+1}`}>
                <TeamChip {...t}/>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
