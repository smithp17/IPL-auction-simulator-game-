'use client'
import { useState } from 'react'
import { getBidIncrement, TIER_PRICE_CAP } from '@/lib/ai/gemini'
import { getPlayerImageUrl, playerAvatar } from '@/lib/ipl/images'

type Player = {
  id:string; name:string; slug:string; age:number; country:string; role:string
  battingStyle:string|null; bowlingStyle:string|null
  batMatches:number; batRuns:number; batAvg:number; batSR:number
  bat50s:number; bat100s:number; batHS:number
  bowlWickets:number; bowlAvg:number; bowlEcon:number; bowlBBI:string|null
  basePrice:number; tier:number; recentForm:number; isOverseas:boolean; prevTeam:string|null
}
type Team = { id:string; name:string; shortName:string; color:string; isUserTeam:boolean }

const ROLE_LABEL:Record<string,string> = {
  BATSMAN:'Batsman', BOWLER:'Bowler', ALL_ROUNDER:'All-Rounder', WICKET_KEEPER:'WK-Batter',
}
const ROLE_COLOR:Record<string,[string,string]> = {
  BATSMAN:       ['#EFF6FF','#2563EB'],
  BOWLER:        ['#FEF2F2','#DC2626'],
  ALL_ROUNDER:   ['#ECFDF5','#059669'],
  WICKET_KEEPER: ['#FFFBEB','#D97706'],
}
const TIER_BADGE = ['','⭐ Marquee','🔵 Elite','⚪ Standard','🟡 Budget']
const FLAG:Record<string,string> = {
  India:'🇮🇳', England:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', Australia:'🇦🇺', 'South Africa':'🇿🇦',
  'New Zealand':'🇳🇿', 'West Indies':'🏝️', Afghanistan:'🇦🇫', 'Sri Lanka':'🇱🇰',
}

function Stat({ v,l,hi }:{v:string|number;l:string;hi?:boolean}) {
  return (
    <div className="flex flex-col items-center gap-0.5 py-3 px-2">
      <span className="font-black text-base num" style={{color:hi?'var(--orange)':'var(--navy)',fontFamily:'var(--font-display)'}}>{v}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wider" style={{color:'var(--text-3)'}}>{l}</span>
    </div>
  )
}

function Ring({ left, paused }:{ left:number; paused:boolean }) {
  const r=26, c=2*Math.PI*r
  const color = paused?'var(--orange)': left<=5?'#9E2A2A': left<=10?'#B45309':'#1B6E54'
  const pct   = paused ? 1 : Math.max(0, left/20)
  return (
    <div className="relative flex items-center justify-center" style={{width:64,height:64}}>
      <svg width="64" height="64" className="-rotate-90" style={{position:'absolute'}}>
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="4"/>
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={c} strokeDashoffset={c*(1-pct)} strokeLinecap="round"
          style={{transition:'stroke-dashoffset 0.5s linear, stroke 0.3s'}}/>
      </svg>
      <span className="font-black text-xl num z-10" style={{color, fontFamily:'var(--font-display)'}}>
        {paused ? '⏸' : left}
      </span>
    </div>
  )
}

export default function PlayerShowcase({ currentPlayer, currentBid, currentBidderTeamId, teams, timeLeft, selling, paused }:{
  currentPlayer:{id:string;player:Player}|null
  currentBid:number; currentBidderTeamId:string|null
  teams:Team[]; timeLeft:number; selling:boolean; paused?:boolean
}) {
  const [imgErr, setImgErr] = useState(false)

  if (!currentPlayer) return (
    <div className="flex items-center justify-center py-12">
      <p className="text-sm" style={{color:'var(--text-3)'}}>Loading…</p>
    </div>
  )

  const p       = currentPlayer.player
  const bidder  = teams.find(t=>t.id===currentBidderTeamId)
  const nextBid = parseFloat((currentBid+getBidIncrement(currentBid)).toFixed(2))
  const [roleBg, roleFg] = ROLE_COLOR[p.role] ?? ['#F8F8F8','#6B7280']
  const cap   = TIER_PRICE_CAP[p.tier] ?? 3
  const pricePct = Math.min(100, (currentBid/cap)*100)
  const imgUrl = getPlayerImageUrl(p.slug)

  const valueBadge = pricePct < 25
    ? { label:'Great Value', color:'#1B6E54', bg:'rgba(27,110,84,0.09)' }
    : pricePct < 50
    ? { label:'Fair Price',  color:'#5C7A3A', bg:'rgba(92,122,58,0.09)' }
    : pricePct < 75
    ? { label:'Premium',     color:'#B45309', bg:'rgba(180,83,9,0.09)' }
    : { label:'Top Dollar!', color:'#9E2A2A', bg:'rgba(158,42,42,0.09)' }

  return (
    <div className="w-full max-w-2xl mx-auto anim-scale-in">
      <div className="rounded-2xl overflow-hidden bg-white" style={{boxShadow:'var(--shadow-lg)', border:'1px solid var(--border)'}}>

        {/* Role header strip */}
        <div className="flex items-center justify-between px-5 py-3"
          style={{background:roleFg+'14', borderBottom:`2px solid ${roleFg}30`}}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full"
              style={{background:roleFg+'22', color:roleFg, boxShadow:'var(--shadow-sm)'}}>
              {ROLE_LABEL[p.role]}
            </span>
            {p.tier <= 2 && (
              <span className="text-xs font-semibold" style={{color:roleFg}}>{TIER_BADGE[p.tier]}</span>
            )}
            {p.isOverseas && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white"
                style={{color:'#7C3AED', boxShadow:'var(--shadow-sm)'}}>Overseas</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{color:'var(--text-2)'}}>Form</span>
            <div className="w-16 h-1.5 rounded-full overflow-hidden bg-white/60">
              <div className="h-full rounded-full" style={{
                width:`${(p.recentForm/10)*100}%`,
                background:p.recentForm>=8.5?'#1B6E54':p.recentForm>=7?'#B45309':'#9E2A2A'
              }}/>
            </div>
            <span className="text-xs font-bold num" style={{color:'var(--text-1)'}}>{p.recentForm}</span>
          </div>
        </div>

        {/* Body */}
        <div className="flex">
          {/* Photo column */}
          <div className="w-40 flex-shrink-0 flex flex-col items-center justify-center py-6 px-4"
            style={{background:`linear-gradient(160deg, ${roleFg}18 0%, var(--bg-card) 100%)`}}>
            <div className="w-28 h-28 rounded-2xl overflow-hidden mb-3"
              style={{boxShadow:`0 0 0 3px ${roleFg}25, 0 4px 20px rgba(0,0,0,0.12)`}}>
              <img
                key={imgErr?'fb':'main'}
                src={imgErr||!imgUrl ? playerAvatar(p.name,p.role) : imgUrl}
                alt={p.name}
                className="w-full h-full object-cover object-top"
                onError={()=>setImgErr(true)}
              />
            </div>
            <div className="text-center">
              <div className="text-lg">{FLAG[p.country]??'🌐'}</div>
              <div className="text-xs font-semibold mt-0.5" style={{color:'var(--text-2)'}}>{p.country}</div>
              <div className="text-xs" style={{color:'var(--text-3)'}}>Age {p.age}</div>
              {p.prevTeam && (
                <div className="text-[10px] mt-1 px-2 py-0.5 rounded-full inline-block"
                  style={{background:'var(--bg-muted)', color:'var(--text-2)'}}>
                  prev: {p.prevTeam}
                </div>
              )}
            </div>
          </div>

          {/* Stats column */}
          <div className="flex-1 p-5 border-l" style={{borderColor:'var(--border)'}}>
            <h2 className="text-2xl font-black tracking-tight mb-0.5" style={{fontFamily:'var(--font-display)', color:'var(--navy)'}}>{p.name}</h2>
            {(p.battingStyle||p.bowlingStyle) && (
              <p className="text-xs mb-4 truncate" style={{color:'var(--text-3)'}}>{p.battingStyle}{p.bowlingStyle?` · ${p.bowlingStyle}`:''}</p>
            )}

            {p.batMatches>0 && (
              <div className="mb-3">
                <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{color:'var(--text-3)'}}>Batting · IPL Career</p>
                <div className="grid grid-cols-4 rounded-xl overflow-hidden"
                  style={{background:'var(--bg-raised)', border:'1px solid var(--border)'}}>
                  <Stat v={p.batMatches} l="Mat"/>
                  <Stat v={p.batRuns.toLocaleString()} l="Runs" hi/>
                  <Stat v={p.batAvg.toFixed(1)} l="Avg"/>
                  <Stat v={p.batSR.toFixed(0)} l="SR"/>
                </div>
                {(p.bat50s>0||p.bat100s>0) && (
                  <div className="flex gap-3 mt-1.5 text-xs" style={{color:'var(--text-3)'}}>
                    <span>50s <strong style={{color:'var(--navy)'}}>{p.bat50s}</strong></span>
                    <span>100s <strong style={{color:'var(--navy)'}}>{p.bat100s}</strong></span>
                    <span>HS <strong style={{color:'var(--navy)'}}>{p.batHS}</strong></span>
                  </div>
                )}
              </div>
            )}
            {p.bowlWickets>0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{color:'var(--text-3)'}}>Bowling · IPL Career</p>
                <div className="grid grid-cols-4 rounded-xl overflow-hidden"
                  style={{background:'var(--bg-raised)', border:'1px solid var(--border)'}}>
                  <Stat v={p.bowlWickets} l="Wkts" hi/>
                  <Stat v={p.bowlAvg.toFixed(1)} l="Avg"/>
                  <Stat v={p.bowlEcon.toFixed(2)} l="Econ"/>
                  <Stat v={p.bowlBBI||'—'} l="BBI"/>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Price-to-cap bar */}
        <div className="h-1" style={{background:'var(--bg-muted)'}}>
          <div className="h-full transition-all duration-700"
            style={{width:`${pricePct}%`, background:pricePct>80?'#9E2A2A':pricePct>55?'#B45309':'var(--orange)'}}/>
        </div>

        {/* Bid footer */}
        <div className="flex items-center justify-between px-5 py-4"
          style={{background:'var(--bg-raised)', borderTop:'1px solid var(--border)'}}>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{color:'var(--text-3)'}}>Current Bid</p>
              <span className="text-[9px] px-1.5 py-0.5 rounded font-bold"
                style={{background:valueBadge.bg, color:valueBadge.color}}>
                {valueBadge.label}
              </span>
            </div>
            <p className="text-3xl font-black num gold-shimmer"
              style={{fontFamily:'var(--font-display)', color:'var(--gold)'}}>
              ₹{currentBid.toFixed(2)} <span className="text-xl">Cr</span>
            </p>
            {bidder
              ? <p className="text-sm font-semibold mt-1" style={{color:bidder.color}}>
                  {bidder.isUserTeam?'🎯 Your bid':`🤖 ${bidder.name}`}
                </p>
              : <p className="text-xs mt-1" style={{color:'var(--text-3)'}}>
                  Base ₹{p.basePrice}Cr · ceiling ₹{cap}Cr
                </p>
            }
          </div>
          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-xs" style={{color:'var(--text-3)'}}>Next raise</p>
              <p className="font-bold num text-sm" style={{color:'var(--navy)'}}>₹{nextBid.toFixed(2)} Cr</p>
              <p className="text-[10px] mt-0.5" style={{color:'var(--text-3)'}}>Cap ₹{cap}Cr</p>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <Ring left={timeLeft} paused={!!paused}/>
              <p className="text-[10px] font-medium" style={{color:'var(--text-3)'}}>
                {paused?'paused':selling?'SOLD':'sec'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
