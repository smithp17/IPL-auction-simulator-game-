'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { IPL_LOGO, getTeamLogo, getPlayerImageUrl, playerAvatar } from '@/lib/ipl/images'

type Player = { id:string; name:string; slug:string; age:number; country:string; role:string; batRuns:number; batAvg:number; batSR:number; bowlWickets:number; bowlEcon:number; basePrice:number; tier:number; recentForm:number; isOverseas:boolean; prevTeam:string|null }
type SP = { id:string; soldPrice:number|null; player:Player }
type TeamSquad = { team:{ id:string; name:string; shortName:string; color:string; isUserTeam:boolean; budget:number; spent:number; remaining:number }; players:SP[] }

const RS:Record<string,string> = { BATSMAN:'BAT', BOWLER:'BOWL', ALL_ROUNDER:'AR', WICKET_KEEPER:'WK' }
const RC:Record<string,string> = { BATSMAN:'#2563EB', BOWLER:'#DC2626', ALL_ROUNDER:'#059669', WICKET_KEEPER:'#D97706' }

function PlayerRow({ sp }:{sp:SP}) {
  const [e,setE]=useState(false)
  const url=getPlayerImageUrl(sp.player.slug)
  const c=RC[sp.player.role]||'#B8760A'
  return (
    <div className="flex items-center gap-3 py-2.5 border-b last:border-0" style={{borderColor:'var(--border)'}}>
      <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0"
        style={{border:`1.5px solid ${c}25`,boxShadow:'var(--shadow-sm)'}}>
        <img src={e||!url?playerAvatar(sp.player.name,sp.player.role):url}
          alt={sp.player.name} className="w-full h-full object-cover object-top"
          onError={()=>setE(true)}/>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{color:'var(--navy)'}}>{sp.player.name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[10px] px-1.5 py-0.5 rounded font-bold"
            style={{background:c+'12',color:c}}>{RS[sp.player.role]}</span>
          <span className="text-[10px]" style={{color:'var(--text-3)'}}>{sp.player.country}{sp.player.isOverseas?' 🌍':''}</span>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-black num" style={{color:'var(--gold)',fontFamily:'var(--font-display)'}}>₹{sp.soldPrice?.toFixed(2)}Cr</p>
        {sp.soldPrice&&sp.soldPrice>sp.player.basePrice*4&&<p className="text-[10px]" style={{color:'#DC2626'}}>🔥 hot pick</p>}
      </div>
    </div>
  )
}

function TLogo({ s,color,size=44 }:{s:string;color:string;size?:number}) {
  const [e,setE]=useState(false)
  return (
    <div className="rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{width:size,height:size,border:`2px solid ${color}45`,boxShadow:`0 2px 14px ${color}25`,background:color+'18'}}>
      {!e
        ? <img src={getTeamLogo(s,color)} alt={s} className="object-contain"
            style={{width:size*0.65,height:size*0.65}} onError={()=>setE(true)}/>
        : <span className="font-black" style={{fontSize:size*0.28,color}}>{s.slice(0,3)}</span>}
    </div>
  )
}

function TeamCard({ sq }:{sq:TeamSquad}) {
  const [open,setOpen]=useState(sq.team.isUserTeam)
  const pct=(sq.team.spent/sq.team.budget)*100
  const rc:Record<string,number>={}
  sq.players.forEach(sp=>{ rc[sp.player.role]=(rc[sp.player.role]||0)+1 })

  return (
    <div className="rounded-2xl overflow-hidden bg-white anim-fade-up"
      style={{border:`1.5px solid ${sq.team.isUserTeam?sq.team.color+'50':'var(--border)'}`,
              boxShadow:sq.team.isUserTeam?`0 4px 24px ${sq.team.color}15, var(--shadow)`:'var(--shadow-sm)'}}>
      <button onClick={()=>setOpen(o=>!o)}
        className="w-full flex items-center gap-3 px-4 py-4 text-left hover:bg-[var(--bg-raised)] transition-colors">
        <TLogo s={sq.team.shortName} color={sq.team.color}/>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold truncate" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{sq.team.name}</span>
            {sq.team.isUserTeam&&<span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold flex-shrink-0" style={{background:'var(--gold-dim)',color:'var(--gold)'}}>YOU</span>}
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{background:'var(--bg-muted)'}}>
              <div className="h-full rounded-full" style={{width:`${pct}%`,background:sq.team.color}}/>
            </div>
            <span className="text-xs num font-semibold whitespace-nowrap" style={{color:'var(--text-2)'}}>
              ₹{sq.team.spent.toFixed(1)}Cr · {sq.players.length}P
            </span>
          </div>
        </div>
        <div className="flex gap-1 flex-wrap justify-end">
          {Object.entries(rc).map(([role,cnt])=>(
            <span key={role} className="text-[10px] px-1.5 py-0.5 rounded font-bold"
              style={{background:RC[role]+'12',color:RC[role]}}>
              {RS[role]} {cnt}
            </span>
          ))}
        </div>
        <span className="ml-2 text-xs flex-shrink-0" style={{color:'var(--text-3)'}}>{open?'▲':'▼'}</span>
      </button>
      <div className="h-0.5" style={{background:`linear-gradient(to right, ${sq.team.color}, transparent)`,opacity:0.5}}/>

      {open&&(
        <div className="px-4 pb-4 pt-3" style={{borderTop:'1px solid var(--border)'}}>
          {sq.players.length===0 ? (
            <p className="text-sm text-center py-5" style={{color:'var(--text-3)'}}>No players purchased</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {[
                  [sq.players.length,'Total Players'],
                  [sq.players.length>0?(sq.team.spent/sq.players.length).toFixed(1)+'Cr':'—','Avg Price'],
                  ['₹'+sq.team.remaining.toFixed(1)+'Cr','Remaining'],
                ].map(([v,l])=>(
                  <div key={String(l)} className="rounded-xl p-2.5 text-center"
                    style={{background:'var(--bg-raised)',border:'1px solid var(--border)'}}>
                    <div className="font-black num text-sm" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{v}</div>
                    <div className="text-[10px] mt-0.5" style={{color:'var(--text-3)'}}>{l}</div>
                  </div>
                ))}
              </div>
              {sq.players.map(sp=><PlayerRow key={sp.id} sp={sp}/>)}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function SquadView({ sessionId }:{ sessionId:string }) {
  const [squads,setSquads]=useState<TeamSquad[]>([])
  const [loading,setLoading]=useState(true)
  const [logoErr,setLogoErr]=useState(false)

  useEffect(()=>{
    fetch(`/api/game/${sessionId}/squad`).then(r=>r.json())
      .then(d=>{ setSquads(d.squads??[]); setLoading(false) })
  },[sessionId])

  if(loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{background:'var(--bg)'}}>
      <div className="text-center">
        {!logoErr?<img src={IPL_LOGO} alt="IPL" className="h-12 mx-auto mb-4 object-contain" onError={()=>setLogoErr(true)}/>
          :<span className="font-black text-lg" style={{color:'var(--gold)'}}>IPL</span>}
        <p className="text-sm" style={{color:'var(--text-3)'}}>Loading squads…</p>
      </div>
    </div>
  )

  const userSquad=squads.find(s=>s.team.isUserTeam)
  const total=squads.reduce((s,sq)=>s+sq.players.length,0)

  return (
    <div className="min-h-screen" style={{background:'var(--bg)'}}>
      <nav className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b"
        style={{background:'var(--bg-card)',borderColor:'var(--border)',boxShadow:'var(--shadow-sm)'}}>
        {!logoErr?<img src={IPL_LOGO} alt="IPL" className="h-9 object-contain" onError={()=>setLogoErr(true)}/>
          :<span className="font-black" style={{color:'var(--gold)'}}>IPL</span>}
        <Link href={`/game/${sessionId}`}
          className="text-sm font-semibold hover:opacity-70 transition-opacity" style={{color:'var(--text-2)'}}>
          ← Back to Auction
        </Link>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 style={{fontFamily:'var(--font-display)',fontWeight:800,fontSize:'2rem',color:'var(--navy)'}}>Final Squads</h1>
          <p className="mt-1 text-sm" style={{color:'var(--text-2)'}}>{total} players distributed across {squads.length} franchises</p>
        </div>

        {userSquad&&(
          <div className="rounded-2xl p-4 mb-6 flex items-center gap-4 bg-white"
            style={{boxShadow:'var(--shadow)',border:`2px solid ${userSquad.team.color}40`}}>
            <TLogo s={userSquad.team.shortName} color={userSquad.team.color} size={52}/>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{color:userSquad.team.color}}>Your Franchise</p>
              <p className="font-black text-xl" style={{fontFamily:'var(--font-display)',color:'var(--navy)'}}>{userSquad.team.name}</p>
              <p className="text-sm mt-0.5" style={{color:'var(--text-2)'}}>
                {userSquad.players.length} players · ₹{userSquad.team.spent.toFixed(2)}Cr spent · ₹{userSquad.team.remaining.toFixed(2)}Cr unused
              </p>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {[...squads].sort((a,b)=>a.team.isUserTeam?-1:b.team.isUserTeam?1:b.players.length-a.players.length)
            .map(sq=><TeamCard key={sq.team.id} sq={sq}/>)}
        </div>

        <div className="mt-8 text-center">
          <Link href="/setup"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl font-bold text-sm text-white transition-all hover:opacity-90"
            style={{background:'var(--orange)',boxShadow:'0 4px 14px rgba(234,88,12,0.25)',fontFamily:'var(--font-display)'}}>
            Start New Auction →
          </Link>
        </div>
      </div>
    </div>
  )
}
