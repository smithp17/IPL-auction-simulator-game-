'use client'
import { useState } from 'react'
import { getBidIncrement } from '@/lib/ai/gemini'
import { getTeamLogo } from '@/lib/ipl/images'

type Team = { id:string; name:string; shortName:string; color:string; isUserTeam:boolean; budget:number; spent:number; remaining:number }
type State = { session:{status:string;bidEndsAt:string|null;isPaused:boolean}; currentBid:number; currentBidderTeamId:string|null }
type SP = { soldPrice:number|null; player:{ role:string } }

const ROLE_KEY:Record<string,string> = { BATSMAN:'BAT', BOWLER:'BOWL', ALL_ROUNDER:'AR', WICKET_KEEPER:'WK' }
const TARGET = { WK:1, BAT:4, AR:3, BOWL:4 }

function Logo({ s,color,size=44 }:{s:string;color:string;size?:number}) {
  const [e,setE] = useState(false)
  return (
    <div className="rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{width:size,height:size,border:`2px solid ${color}50`,boxShadow:`0 2px 12px ${color}30`,background:color+'18'}}>
      {!e
        ? <img src={getTeamLogo(s,color)} alt={s} className="object-contain"
            style={{width:size*0.62,height:size*0.62}} onError={()=>setE(true)}/>
        : <span className="font-black" style={{fontSize:size*0.3,color}}>{s.slice(0,3)}</span>}
    </div>
  )
}

export default function BidPanel({ state,userTeam,timeLeft,onBid,userSquad }:{
  state:State; userTeam:Team|null; timeLeft:number; onBid:()=>void; userSquad?:SP[]
}) {
  if (!userTeam) return null
  const isLeading = state.currentBidderTeamId===userTeam.id
  const nextBid   = parseFloat((state.currentBid+getBidIncrement(state.currentBid)).toFixed(2))
  const canBid    = !isLeading && nextBid<=userTeam.remaining && state.session.status==='AUCTION' && timeLeft>0 && !state.session.isPaused
  const budgetPct = (userTeam.remaining/userTeam.budget)*100
  const budgetColor = budgetPct>50?'#1B6E54':budgetPct>25?'#B45309':'#9E2A2A'

  // Squad composition needs
  const counts = { WK:0, BAT:0, AR:0, BOWL:0 }
  ;(userSquad??[]).forEach(sp => {
    const k = ROLE_KEY[sp.player.role]
    if (k && k in counts) counts[k as keyof typeof counts]++
  })
  const totalInSquad = Object.values(counts).reduce((a,b)=>a+b,0)
  const needs = Object.entries(TARGET)
    .filter(([k,t])=>counts[k as keyof typeof counts]<t)
    .map(([k,t])=>`${t-counts[k as keyof typeof counts]}×${k}`)

  return (
    <div className="rounded-2xl overflow-hidden bg-white" style={{boxShadow:'var(--shadow-md)', border:'1.5px solid var(--border-md)'}}>
      <div className="flex items-center gap-4 px-4 py-3.5">
        {/* Identity */}
        <Logo s={userTeam.shortName} color={userTeam.color}/>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-bold text-sm truncate" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{userTeam.name}</span>
            <span className="text-[9px] px-2 py-0.5 rounded-full font-bold"
              style={{background:'var(--orange-dim)',color:'var(--orange)'}}>YOUR TEAM</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full overflow-hidden" style={{background:'var(--bg-muted)'}}>
              <div className="h-full rounded-full transition-all duration-700"
                style={{width:`${budgetPct}%`,background:budgetColor}}/>
            </div>
            <span className="text-xs num font-bold whitespace-nowrap" style={{color:budgetColor}}>
              ₹{userTeam.remaining.toFixed(1)}Cr
            </span>
          </div>
        </div>

        {/* Action */}
        {isLeading ? (
          <div className="flex flex-col items-center px-4 py-2.5 rounded-xl"
            style={{background:'rgba(27,110,84,0.08)',border:'1.5px solid rgba(27,110,84,0.25)',minWidth:130}}>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{color:'#1B6E54'}}>✓ Leading</span>
            <span className="text-lg font-black num mt-0.5" style={{color:'#1B6E54',fontFamily:'var(--font-display)'}}>
              ₹{state.currentBid.toFixed(2)}Cr
            </span>
            <span className="text-[9px] mt-0.5" style={{color:'rgba(27,110,84,0.6)'}}>wait for others…</span>
          </div>
        ) : (
          <button onClick={onBid} disabled={!canBid}
            className="flex flex-col items-center px-5 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: canBid ? userTeam.color : 'var(--bg-muted)',
              color: canBid ? 'white' : 'var(--text-3)',
              boxShadow: canBid ? `0 4px 16px ${userTeam.color}35` : 'none',
              minWidth: 130,
              border: canBid ? 'none' : '1px solid var(--border)',
            }}>
            {canBid ? (
              <>
                <span className="text-[10px] font-semibold opacity-80 uppercase tracking-wider">Raise Bid</span>
                <span className="text-lg font-black num" style={{fontFamily:'var(--font-display)'}}>₹{nextBid.toFixed(2)} Cr</span>
                <span className="text-[9px] mt-0.5" style={{opacity:0.55}}>Space ↑</span>
              </>
            ) : state.session.isPaused ? (
              <span className="text-xs font-semibold" style={{color:'var(--text-2)'}}>Auction paused</span>
            ) : nextBid>userTeam.remaining ? (
              <span className="text-xs" style={{color:'var(--text-2)'}}>Budget exceeded</span>
            ) : (
              <span className="text-xs" style={{color:'var(--text-2)'}}>You're leading</span>
            )}
          </button>
        )}
      </div>

      {/* Footer strip */}
      <div className="flex items-center justify-between px-4 py-2 border-t"
        style={{borderColor:'var(--border)',background:'var(--bg-raised)'}}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-xs whitespace-nowrap" style={{color:'var(--text-3)'}}>
            Spent <strong className="num" style={{color:'var(--navy)'}}>₹{userTeam.spent.toFixed(1)}Cr</strong>
          </span>
          {needs.length>0 && totalInSquad<12 && (
            <>
              <span style={{color:'var(--border-md)',fontSize:12}}>·</span>
              <span className="text-xs truncate" style={{color:'var(--text-3)'}}>
                Need{' '}
                <span className="font-semibold" style={{color:'var(--text-2)'}}>
                  {needs.slice(0,3).join(', ')}
                </span>
              </span>
            </>
          )}
          {needs.length===0 && totalInSquad>0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded"
              style={{background:'rgba(27,110,84,0.08)',color:'#1B6E54'}}>
              Squad ✓
            </span>
          )}
        </div>
        <span className="text-xs flex-shrink-0" style={{color:'var(--text-3)'}}>
          {totalInSquad}P · ₹{userTeam.budget}Cr
        </span>
      </div>
    </div>
  )
}
