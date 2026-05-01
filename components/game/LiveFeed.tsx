'use client'
import { useEffect, useRef, useState } from 'react'
import { getTeamLogo } from '@/lib/ipl/images'

type Bid = {
  id:string; teamId:string; teamName:string; teamShort:string; teamColor:string
  amount:number; isAI:boolean; reasoning:string|null; timestamp:string
}
type Thinking = { teamId:string; teamName:string; teamShort:string; teamColor:string }|null

function Logo({ s,color }:{s:string;color:string}) {
  const [e,setE] = useState(false)
  return (
    <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{border:`1.5px solid ${color}40`, boxShadow:'var(--shadow-sm)', background:color+'18'}}>
      {!e
        ? <img src={getTeamLogo(s,color)} alt={s} className="w-5 h-5 object-contain" onError={()=>setE(true)}/>
        : <span className="font-bold text-[9px]" style={{color}}>{s.slice(0,2)}</span>}
    </div>
  )
}

export default function LiveFeed({ bids, thinking }:{ bids:Bid[]; thinking:Thinking }) {
  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(()=>{ bottomRef.current?.scrollIntoView({behavior:'smooth'}) },[bids.length])

  return (
    <div className="flex flex-col h-full" style={{background:'var(--bg-raised)'}}>
      <div className="px-4 py-3 bg-white border-b flex items-center justify-between"
        style={{borderColor:'var(--border)'}}>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full live-dot" style={{background:'var(--red)'}}/>
          <span className="text-xs font-bold uppercase tracking-widest" style={{color:'var(--navy)'}}>Bids This Player</span>
        </div>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full num"
          style={{background:'var(--orange-dim)', color:'var(--orange)'}}>
          {bids.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">

        {/* Thinking */}
        {thinking && (
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl anim-fade-in bg-white"
            style={{border:'1.5px dashed rgba(37,99,235,0.3)', boxShadow:'var(--shadow-sm)'}}>
            <Logo s={thinking.teamShort} color={thinking.teamColor}/>
            <div>
              <p className="text-xs font-semibold" style={{color:'#2E5DBE'}}>{thinking.teamName}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px]" style={{color:'var(--text-3)'}}>evaluating</span>
                <div className="flex gap-0.5">
                  {[0,1,2].map(i=>(
                    <div key={i} className="w-1 h-1 rounded-full live-dot"
                      style={{background:'#2E5DBE', animationDelay:`${i*0.2}s`}}/>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bids */}
        {[...bids].reverse().map((b,i)=>(
          <div key={b.id}
            className="rounded-xl overflow-hidden bg-white anim-slide-r"
            style={{border:`1px solid ${b.teamColor}20`, boxShadow:'var(--shadow-sm)', animationDelay:`${i*0.03}s`}}>
            <div className="flex items-center gap-2.5 px-3 py-2.5">
              <Logo s={b.teamShort} color={b.teamColor}/>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate" style={{color:b.teamColor}}>
                  {b.isAI?`🤖 ${b.teamName}`:'🎯 You'}
                </p>
                {b.reasoning && (
                  <p className="text-[10px] mt-0.5 italic leading-tight line-clamp-1" style={{color:'var(--text-3)'}}>
                    "{b.reasoning}"
                  </p>
                )}
              </div>
              <span className="text-sm font-black num flex-shrink-0" style={{color:'var(--gold)', fontFamily:'var(--font-display)'}}>
                ₹{b.amount.toFixed(2)}Cr
              </span>
            </div>
            <div className="h-0.5" style={{background:`linear-gradient(to right, ${b.teamColor}, transparent)`, opacity:0.4}}/>
          </div>
        ))}

        {!bids.length && !thinking && (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <div className="text-2xl opacity-20">🔨</div>
            <p className="text-xs font-medium" style={{color:'var(--text-3)'}}>No bids yet</p>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>
    </div>
  )
}
