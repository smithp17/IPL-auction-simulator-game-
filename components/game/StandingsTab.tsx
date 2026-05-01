'use client'
import { useState } from 'react'
import { getTeamLogo, getPlayerImageUrl, playerAvatar } from '@/lib/ipl/images'

type Player  = { slug:string; name:string; role:string }
type SP      = { soldPrice:number|null; player:Player }
type Team    = { id:string; name:string; shortName:string; color:string; isUserTeam:boolean; budget:number; spent:number; remaining:number }
type Standing = { team:Team; players:SP[] }

const RS:Record<string,string> = { BATSMAN:'BAT', BOWLER:'BOWL', ALL_ROUNDER:'AR', WICKET_KEEPER:'WK' }
const RC:Record<string,string> = { BATSMAN:'#2563EB', BOWLER:'#DC2626', ALL_ROUNDER:'#059669', WICKET_KEEPER:'#D97706' }

function TLogo({ s,color }:{s:string;color:string}) {
  const [e,setE]=useState(false)
  return (
    <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden"
      style={{border:`1.5px solid ${color}40`,boxShadow:'var(--shadow-sm)',background:color+'18'}}>
      {!e
        ? <img src={getTeamLogo(s,color)} alt={s} className="w-6 h-6 object-contain" onError={()=>setE(true)}/>
        : <span className="font-bold text-[9px]" style={{color}}>{s.slice(0,3)}</span>}
    </div>
  )
}

function PlayerPip({ sp }:{sp:SP}) {
  const [e,setE]=useState(false)
  const url=getPlayerImageUrl(sp.player.slug)
  const c=RC[sp.player.role]||'#B8760A'
  return (
    <div className="relative" title={`${sp.player.name} · ₹${sp.soldPrice?.toFixed(2)}Cr`}>
      <div className="w-9 h-9 rounded-xl overflow-hidden bg-white"
        style={{border:`1.5px solid ${c}25`,boxShadow:'var(--shadow-sm)'}}>
        <img src={e||!url?playerAvatar(sp.player.name,sp.player.role):url}
          alt={sp.player.name} className="w-full h-full object-cover object-top"
          onError={()=>setE(true)}/>
      </div>
      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-sm flex items-center justify-center"
        style={{background:c,fontSize:6,color:'#fff',fontWeight:800}}>
        {RS[sp.player.role]?.[0]}
      </div>
    </div>
  )
}

function TeamRow({ sq, rank }:{sq:Standing; rank:number}) {
  const [open,setOpen]=useState(sq.team.isUserTeam)
  const { team,players } = sq
  const pct = (team.remaining/team.budget)*100
  const budgetColor = pct>50?'#1B6E54':pct>25?'#B45309':'#9E2A2A'
  const rc:Record<string,number>={}
  players.forEach(sp=>{ rc[sp.player.role]=(rc[sp.player.role]||0)+1 })

  return (
    <div className="rounded-2xl overflow-hidden bg-white anim-fade-up"
      style={{border:`1.5px solid ${team.isUserTeam?team.color+'50':'var(--border)'}`,
              boxShadow: team.isUserTeam?`0 4px 20px ${team.color}15, var(--shadow)`:'var(--shadow-sm)'}}>
      <button onClick={()=>setOpen(o=>!o)}
        className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-[var(--bg-raised)] transition-colors">
        {/* Rank */}
        <span className="w-6 text-center text-sm font-black" style={{color:'var(--text-3)',fontFamily:'var(--font-display)'}}>
          {rank}
        </span>
        <TLogo s={team.shortName} color={team.color}/>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm truncate" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{team.name}</span>
            {team.isUserTeam && (
              <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold"
                style={{background:'var(--gold-dim)',color:'var(--gold)'}}>YOU</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{background:'var(--bg-muted)'}}>
              <div className="h-full rounded-full transition-all"
                style={{width:`${pct}%`,background:budgetColor}}/>
            </div>
            <span className="text-xs num font-bold" style={{color:budgetColor,flexShrink:0}}>₹{team.remaining.toFixed(1)}Cr</span>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-xl font-black num" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{players.length}</div>
          <div className="text-[10px]" style={{color:'var(--text-3)'}}>players</div>
        </div>
        <span className="ml-1 text-xs" style={{color:'var(--text-3)'}}>{open?'▲':'▼'}</span>
      </button>

      {/* Colour line */}
      <div className="h-0.5" style={{background:`linear-gradient(to right, ${team.color}, transparent)`,opacity:0.5}}/>

      {open && (
        <div className="px-4 pb-4 pt-3" style={{borderTop:'1px solid var(--border)'}}>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              [players.filter(p=>p.player.role==='BATSMAN').length+players.filter(p=>p.player.role==='WICKET_KEEPER').length, 'Batters'],
              [players.filter(p=>p.player.role==='ALL_ROUNDER').length, 'All-Rounders'],
              [players.filter(p=>p.player.role==='BOWLER').length, 'Bowlers'],
            ].map(([v,l])=>(
              <div key={String(l)} className="rounded-xl p-2.5 text-center"
                style={{background:'var(--bg-raised)',border:'1px solid var(--border)'}}>
                <div className="font-black num text-base" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{v}</div>
                <div className="text-[10px] mt-0.5" style={{color:'var(--text-3)'}}>{l}</div>
              </div>
            ))}
          </div>

          {/* Role chips */}
          {Object.keys(rc).length>0 && (
            <div className="flex items-center gap-1.5 mb-3">
              {Object.entries(rc).map(([role,cnt])=>(
                <span key={role} className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                  style={{background:RC[role]+'12',color:RC[role]}}>
                  {RS[role]} {cnt}
                </span>
              ))}
              <span className="ml-auto text-xs num" style={{color:'var(--text-3)'}}>₹{team.spent.toFixed(1)} spent</span>
            </div>
          )}

          {/* Player pips */}
          {players.length>0 ? (
            <div className="flex flex-wrap gap-2">
              {players.slice(0,10).map(sp=><PlayerPip key={sp.player.slug} sp={sp}/>)}
              {players.length>10 && (
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-[10px] font-bold bg-white"
                  style={{border:'1px solid var(--border)',color:'var(--text-3)'}}>
                  +{players.length-10}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-center py-3" style={{color:'var(--text-3)'}}>No players purchased yet</p>
          )}
        </div>
      )}
    </div>
  )
}

export default function StandingsTab({ teams, squadsByTeam }:{
  teams:Team[]; squadsByTeam:Record<string,SP[]>
}) {
  const standings:Standing[] = [...teams]
    .sort((a,b)=>{ if(a.isUserTeam) return -1; if(b.isUserTeam) return 1; return b.remaining-a.remaining })
    .map(t=>({ team:t, players:squadsByTeam[t.id]??[] }))

  return (
    <div className="h-full overflow-y-auto px-3 py-3 space-y-2.5" style={{background:'var(--bg-raised)'}}>
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-bold uppercase tracking-widest" style={{color:'var(--navy)'}}>Live Standings</p>
        <p className="text-xs" style={{color:'var(--text-3)'}}>sorted by purse remaining</p>
      </div>
      {standings.map((sq,i)=><TeamRow key={sq.team.id} sq={sq} rank={i+1}/>)}
    </div>
  )
}
