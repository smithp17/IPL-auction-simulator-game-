'use client'
import { useState } from 'react'
import { getTeamLogo } from '@/lib/ipl/images'

type Team = { id:string; name:string; shortName:string; color:string; isUserTeam:boolean; budget:number; spent:number; remaining:number; isCurrentBidder:boolean; playerCount:number; overseasCount:number }

function Logo({ s,color,size=36 }:{s:string;color:string;size?:number}) {
  const [e,setE] = useState(false)
  return (
    <div className="rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{width:size,height:size,border:`1.5px solid ${color}40`,boxShadow:'var(--shadow-sm)',background:color+'18'}}>
      {!e
        ? <img src={getTeamLogo(s,color)} alt={s} className="object-contain"
            style={{width:size*0.62,height:size*0.62}} onError={()=>setE(true)}/>
        : <span className="font-black" style={{fontSize:size*0.28,color}}>{s.slice(0,3)}</span>}
    </div>
  )
}

export default function TeamPanel({ teams, thinking }:{
  teams:Team[]; thinking:{teamId:string}|null
}) {
  const sorted = [...teams].sort((a,b)=>{
    if (a.isCurrentBidder) return -1
    if (b.isCurrentBidder) return 1
    if (a.isUserTeam) return -1
    if (b.isUserTeam) return 1
    return b.spent - a.spent
  })

  return (
    <div className="flex flex-col h-full" style={{background:'var(--bg-raised)'}}>
      <div className="px-4 py-3 bg-white border-b" style={{borderColor:'var(--border)'}}>
        <p className="text-xs font-bold uppercase tracking-widest" style={{color:'var(--navy)'}}>Franchises</p>
      </div>
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {sorted.map(t=>{
          const pct = (t.remaining/t.budget)*100
          const bc = pct>50?'#1B6E54':pct>25?'#B45309':'#9E2A2A'
          const isThinking = thinking?.teamId===t.id
          const isLeading  = t.isCurrentBidder
          return (
            <div key={t.id} className="rounded-xl p-2.5 bg-white transition-all"
              style={{
                border:`1.5px solid ${isLeading?t.color+'50':'var(--border)'}`,
                boxShadow: isLeading?`0 2px 12px ${t.color}20, var(--shadow-sm)`:'var(--shadow-sm)',
              }}>
              <div className="flex items-center gap-2.5">
                <Logo s={t.shortName} color={t.color}/>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="text-xs font-bold truncate" style={{color:'var(--navy)'}}>{t.shortName}</span>
                    {t.isUserTeam && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold"
                        style={{background:'var(--gold-dim)',color:'var(--gold)'}}>YOU</span>
                    )}
                    {isLeading && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold animate-pulse"
                        style={{background:t.color+'15',color:t.color}}>BIDDING</span>
                    )}
                    {isThinking && !isLeading && (
                      <div className="flex gap-0.5 ml-0.5">
                        {[0,1,2].map(i=>(
                          <div key={i} className="w-1 h-1 rounded-full live-dot"
                            style={{background:'#2E5DBE',animationDelay:`${i*0.15}s`}}/>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{background:'var(--bg-muted)'}}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{width:`${pct}%`,background:bc}}/>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-black num" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>
                    ₹{t.remaining.toFixed(0)}
                  </div>
                  <div className="text-[9px] font-medium" style={{color:'var(--text-3)'}}>
                    {t.playerCount}P · {t.overseasCount}O
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
