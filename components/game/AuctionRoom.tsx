'use client'
import { useEffect, useState, useRef, useCallback } from 'react'
import { io as socketIO, Socket } from 'socket.io-client'
import PlayerShowcase from './PlayerShowcase'
import TeamPanel from './TeamPanel'
import BidPanel from './BidPanel'
import LiveFeed from './LiveFeed'
import StandingsTab from './StandingsTab'
import Link from 'next/link'
import { IPL_LOGO } from '@/lib/ipl/images'
import { useAuctioneer } from '@/hooks/useAuctioneer'

type Player = {
  id:string; name:string; slug:string; age:number; country:string; role:string
  battingStyle:string|null; bowlingStyle:string|null
  batMatches:number; batRuns:number; batAvg:number; batSR:number
  bat50s:number; bat100s:number; batHS:number
  bowlWickets:number; bowlAvg:number; bowlEcon:number; bowlSR:number; bowlBBI:string|null
  basePrice:number; tier:number; recentForm:number; isOverseas:boolean; prevTeam:string|null
}
type CurrentPlayer = { id:string; status:string; soldPrice:number|null; orderIndex:number; player:Player }
type Team = { id:string; name:string; shortName:string; color:string; isUserTeam:boolean; budget:number; spent:number; remaining:number; isCurrentBidder:boolean; playerCount:number; overseasCount:number }
type BidEntry = { id:string; teamId:string; teamName:string; teamShort:string; teamColor:string; amount:number; isAI:boolean; reasoning:string|null; timestamp:string }
type AuctionState = {
  session:{ id:string; status:string; isPaused:boolean; currentPlayerIdx:number; bidEndsAt:string|null; totalPlayers:number; soldCount:number; unsoldCount:number }
  currentPlayer:CurrentPlayer|null; currentBid:number; currentBidderTeamId:string|null
  teams:Team[]; recentBids:BidEntry[]
}
type Thinking = { teamId:string; teamName:string; teamShort:string; teamColor:string }|null
type SquadPlayer = { soldPrice:number|null; player:{ slug:string; name:string; role:string } }
type Tab = 'auction'|'standings'

function IPLLogoImg() {
  const [e,setE]=useState(false)
  if (e) return <span className="font-black tracking-widest text-sm" style={{color:'var(--gold)',fontFamily:'var(--font-display)'}}>IPL</span>
  return <img src={IPL_LOGO} alt="IPL" className="h-8 object-contain" onError={()=>setE(true)}/>
}

export default function AuctionRoom({ sessionId }:{ sessionId:string }) {
  const [state,setState]       = useState<AuctionState|null>(null)
  const [thinking,setThinking] = useState<Thinking>(null)
  const [timeLeft,setTimeLeft] = useState(0)
  const [loading,setLoading]   = useState(true)
  const [selling,setSelling]   = useState(false)
  const [starting,setStarting] = useState(false)
  const [tab,setTab]           = useState<Tab>('auction')
  const [squads,setSquads]     = useState<Record<string,SquadPlayer[]>>({})
  const [bidToast,setBidToast] = useState<{show:boolean;amount:number}>({show:false,amount:0})

  const socketRef     = useRef<Socket|null>(null)
  const timerRef      = useRef<NodeJS.Timeout|null>(null)
  const sellRef       = useRef<NodeJS.Timeout|null>(null)
  const lastBidRef    = useRef('')
  const lastPlayerRef = useRef('')
  const handleBidCbRef = useRef<()=>Promise<void>>(async()=>{})

  const voice = useAuctioneer()
  const goingOnceRef  = useRef(false)
  const goingTwiceRef = useRef(false)

  const fetchState = useCallback(async () => {
    const res = await fetch(`/api/game/${sessionId}/state`)
    if (res.ok) { const d=await res.json(); setState(d) }
    setLoading(false)
  },[sessionId])

  const fetchSquads = useCallback(async () => {
    const res = await fetch(`/api/game/${sessionId}/squad`)
    if (!res.ok) return
    const d=await res.json()
    const map:Record<string,SquadPlayer[]>={}
    for (const sq of d.squads??[]) {
      map[sq.team.id]=sq.players.map((p:{ soldPrice:number|null; player:{ slug:string; name:string; role:string } })=>({soldPrice:p.soldPrice,player:{slug:p.player.slug,name:p.player.name,role:p.player.role}}))
    }
    setSquads(map)
  },[sessionId])

  // Countdown + going-once / going-twice triggers
  useEffect(()=>{
    if (!state?.session.bidEndsAt||state.session.isPaused){setTimeLeft(0);return}
    goingOnceRef.current  = false
    goingTwiceRef.current = false
    const tick=()=>{
      const left=Math.max(0,Math.ceil((new Date(state.session.bidEndsAt!).getTime()-Date.now())/1000))
      setTimeLeft(left)
      if (left===7 && !goingOnceRef.current && state.currentBidderTeamId) {
        goingOnceRef.current=true
        const bidder=state.teams.find(t=>t.id===state.currentBidderTeamId)
        voice.announceGoingOnce(bidder?.name??'', state.currentBid)
      }
      if (left===3 && !goingTwiceRef.current && state.currentBidderTeamId) {
        goingTwiceRef.current=true
        const bidder=state.teams.find(t=>t.id===state.currentBidderTeamId)
        voice.announceGoingTwice(bidder?.name??'', state.currentBid)
      }
    }
    tick(); timerRef.current=setInterval(tick,500)
    return ()=>{ if(timerRef.current) clearInterval(timerRef.current) }
  },[state?.session.bidEndsAt,state?.session.isPaused,state?.currentBidderTeamId]) // eslint-disable-line

  // Auto-sell
  useEffect(()=>{
    if(state?.session.isPaused) return
    if(timeLeft===0&&state?.session.status==='AUCTION'&&state.session.bidEndsAt&&!selling){
      const ms=new Date(state.session.bidEndsAt).getTime()-Date.now()
      if(ms<-500){
        if(sellRef.current) clearTimeout(sellRef.current)
        sellRef.current=setTimeout(async()=>{
          setSelling(true)
          try{ await fetch(`/api/game/${sessionId}/sell`,{method:'POST'}) }
          finally{ setSelling(false) }
        },800)
      }
    }
  },[timeLeft,state,selling,sessionId])

  // Voice: announce new player
  useEffect(()=>{
    if(!state?.currentPlayer) return
    const pId=state.currentPlayer.id
    if(lastPlayerRef.current===pId) return
    lastPlayerRef.current=pId
    const p=state.currentPlayer.player
    voice.announcePlayer(p.name,p.role,p.country,p.tier,p.basePrice)
  },[state?.currentPlayer?.id]) // eslint-disable-line

  // Socket + polling
  useEffect(()=>{
    fetchState(); fetchSquads()
    const socket=socketIO({path:'/api/socketio'})
    socketRef.current=socket
    socket.on('connect',()=>socket.emit('join:auction',`session:${sessionId}`))
    socket.on('auction:state',(d:AuctionState)=>{ setState(d); setThinking(null) })
    socket.on('auction:bid',(d:{ teamId:string; teamName:string; amount:number; isAI:boolean })=>{
      setThinking(null)
      const k=`${d.teamId}-${d.amount}`
      if(lastBidRef.current===k) return
      lastBidRef.current=k
      if(d.isAI) voice.announceBid(d.teamName,d.amount)
    })
    socket.on('ai:thinking',(d:Thinking)=>setThinking(d))
    socket.on('player:sold',(d:{playerName:string;teamName:string;amount:number})=>{
      voice.announceSold(d.playerName,d.teamName,d.amount); fetchSquads()
    })
    socket.on('player:unsold',(d:{playerName:string})=>voice.announceUnsold(d.playerName))
    socket.on('auction:paused',()=>{ voice.announcePause(); fetchState() })
    socket.on('auction:resumed',(d:AuctionState)=>{ setState(d); voice.announceResume() })
    socket.on('auction:ended',(d:AuctionState)=>{ setState(d); fetchSquads() })
    const poll=setInterval(()=>{ fetchState(); fetchSquads() },4000)
    return ()=>{
      socket.disconnect(); clearInterval(poll)
      if(timerRef.current) clearInterval(timerRef.current)
      if(sellRef.current) clearTimeout(sellRef.current)
    }
  },[sessionId,fetchState,fetchSquads]) // eslint-disable-line

  // Keep handleBid ref fresh every render
  useEffect(()=>{ handleBidCbRef.current = handleBid })

  // Keyboard shortcut: Space to bid
  useEffect(()=>{
    const handler=(e:KeyboardEvent)=>{
      const el=e.target as HTMLElement
      if(e.code!=='Space') return
      if(el.tagName==='BUTTON'||el.tagName==='INPUT'||el.tagName==='TEXTAREA') return
      e.preventDefault()
      handleBidCbRef.current()
    }
    window.addEventListener('keydown',handler)
    return ()=>window.removeEventListener('keydown',handler)
  },[])

  async function handleStart(){ setStarting(true); await fetch(`/api/game/${sessionId}/start`,{method:'POST'}); setStarting(false); fetchState() }
  async function handleBid(){
    if(!state) return
    const res=await fetch(`/api/game/${sessionId}/bid`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({currentBid:state.currentBid})})
    if(res.ok){
      const d=await res.json()
      voice.announceUserBid(d.bidAmount)
      setBidToast({show:true,amount:d.bidAmount})
      setTimeout(()=>setBidToast({show:false,amount:0}),2500)
    }
  }
  async function togglePause(){
    if(!state) return
    await fetch(`/api/game/${sessionId}/${state.session.isPaused?'resume':'pause'}`,{method:'POST'})
    fetchState()
  }

  if(loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{background:'var(--bg)'}}>
      <div className="text-center"><IPLLogoImg/><p className="mt-3 text-sm" style={{color:'var(--text-3)'}}>Loading auction…</p></div>
    </div>
  )
  if(!state) return <div className="min-h-screen flex items-center justify-center" style={{background:'var(--bg)'}}><p style={{color:'var(--text-2)'}}>Session not found</p></div>

  const userTeam = state.teams.find(t=>t.isUserTeam)??null
  const userSquad = userTeam ? squads[userTeam.id]??[] : []
  const progress = state.session.totalPlayers>0 ? ((state.session.soldCount+state.session.unsoldCount)/state.session.totalPlayers)*100 : 0

  // ── SETUP ──────────────────────────────────────────────────────
  if(state.session.status==='SETUP') return (
    <div className="min-h-screen flex flex-col" style={{background:'var(--bg)'}}>
      <nav className="sticky top-0 z-50 flex items-center justify-between px-5 py-3 bg-white border-b" style={{borderColor:'var(--border)',boxShadow:'var(--shadow-sm)'}}>
        <IPLLogoImg/><Link href="/setup" className="text-sm font-medium" style={{color:'var(--text-2)'}}>← Change Team</Link>
      </nav>
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-6">
            <div className="text-5xl mb-3">🏟️</div>
            <h1 style={{fontFamily:'var(--font-display)',fontWeight:800,fontSize:'1.9rem',color:'var(--navy)'}}>Ready to Auction</h1>
            <p className="mt-1 text-sm" style={{color:'var(--text-2)'}}>{state.session.totalPlayers} players · {state.teams.length} franchises · ₹100 Crore each</p>
          </div>
          {userTeam && (
            <div className="rounded-2xl p-4 mb-5 flex items-center gap-3 bg-white" style={{boxShadow:'var(--shadow)',border:`2px solid ${userTeam.color}30`}}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm text-white flex-shrink-0" style={{background:userTeam.color,fontFamily:'var(--font-display)'}}>{userTeam.shortName}</div>
              <div><p className="font-bold" style={{color:'var(--navy)',fontFamily:'var(--font-display)'}}>{userTeam.name}</p><p className="text-xs mt-0.5" style={{color:'var(--text-2)'}}>₹{userTeam.budget} Crore budget</p></div>
            </div>
          )}
          <div className="rounded-2xl p-4 mb-5 space-y-2.5 bg-white" style={{boxShadow:'var(--shadow)',border:'1px solid var(--border)'}}>
            {['Marquee players open the auction','AI teams consult Gemini before every bid','15-second shot clock resets on each bid','Press Space to bid instantly · Voice commentary on'].map(t=>(
              <div key={t} className="flex items-center gap-2.5 text-sm">
                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{background:'var(--orange)'}}/>
                <span style={{color:'var(--text-2)'}}>{t}</span>
              </div>
            ))}
          </div>
          <button onClick={handleStart} disabled={starting}
            className="w-full py-3.5 rounded-2xl font-bold text-sm text-white transition-all hover:opacity-90 disabled:opacity-50"
            style={{background:'var(--orange)',boxShadow:'0 4px 18px rgba(30,94,71,0.30)',fontFamily:'var(--font-display)'}}>
            {starting?'Preparing…':'Begin Auction →'}
          </button>
        </div>
      </div>
    </div>
  )

  // ── ENDED ──────────────────────────────────────────────────────
  if(state.session.status==='ENDED') return (
    <div className="min-h-screen flex flex-col" style={{background:'var(--bg)'}}>
      <nav className="sticky top-0 z-50 flex items-center px-5 py-3 bg-white border-b" style={{borderColor:'var(--border)',boxShadow:'var(--shadow-sm)'}}><IPLLogoImg/></nav>
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="text-5xl mb-4">🏆</div>
          <h1 style={{fontFamily:'var(--font-display)',fontWeight:800,fontSize:'2rem',color:'var(--navy)'}}>Auction Complete!</h1>
          <p className="text-sm mt-1 mb-6" style={{color:'var(--text-2)'}}>{state.session.soldCount} sold · {state.session.unsoldCount} unsold</p>
          {userTeam && (
            <div className="rounded-2xl p-4 mb-5 bg-white" style={{boxShadow:'var(--shadow)',border:`2px solid ${userTeam.color}40`}}>
              <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{color:userTeam.color}}>Your Franchise</p>
              <p className="text-xl font-black" style={{fontFamily:'var(--font-display)',color:'var(--navy)'}}>{userTeam.name}</p>
              <p className="text-sm mt-1" style={{color:'var(--text-2)'}}>₹{userTeam.spent.toFixed(2)}Cr spent · ₹{userTeam.remaining.toFixed(2)}Cr remaining</p>
            </div>
          )}
          <Link href={`/game/${sessionId}/squad`}
            className="block w-full py-3.5 rounded-2xl font-bold text-sm text-white mb-3 transition-all hover:opacity-90"
            style={{background:'var(--orange)',boxShadow:'0 4px 14px rgba(30,94,71,0.28)',fontFamily:'var(--font-display)'}}>
            View All Squads →
          </Link>
          <Link href="/setup"
            className="block w-full py-3 rounded-2xl font-semibold text-sm transition-all hover:opacity-80 bg-white"
            style={{border:'1.5px solid var(--border-md)',color:'var(--navy)',boxShadow:'var(--shadow-sm)'}}>
            New Auction
          </Link>
        </div>
      </div>
    </div>
  )

  // ── AUCTION ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col" style={{background:'var(--bg)'}}>

      {/* Bid confirmation toast */}
      {bidToast.show && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[200] anim-slide-down pointer-events-none">
          <div className="flex items-center gap-2.5 px-5 py-3 rounded-2xl text-white text-sm font-bold"
            style={{background:'#1E5E47',boxShadow:'0 4px 20px rgba(30,94,71,0.40)'}}>
            <span>✅</span>
            <span>Bid placed — ₹{bidToast.amount.toFixed(2)} Cr</span>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 flex items-center gap-3 px-4 py-2.5 bg-white border-b flex-shrink-0"
        style={{borderColor:'var(--border)',boxShadow:'var(--shadow-sm)'}}>
        <IPLLogoImg/>

        {/* Progress */}
        <div className="flex-1 max-w-xs mx-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs num font-semibold" style={{color:'var(--text-2)'}}>
              {state.session.soldCount+state.session.unsoldCount}/{state.session.totalPlayers}
            </span>
            {state.session.isPaused && (
              <span className="text-xs font-bold" style={{color:'var(--orange)'}}>⏸ PAUSED</span>
            )}
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{background:'var(--bg-muted)'}}>
            <div className="h-full rounded-full transition-all duration-700"
              style={{width:`${progress}%`,background:'var(--orange)'}}/>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl overflow-hidden flex-shrink-0"
          style={{background:'var(--bg-raised)',border:'1.5px solid var(--border-md)'}}>
          {(['auction','standings'] as Tab[]).map(t=>(
            <button key={t} onClick={()=>setTab(t)}
              className="px-3 py-1.5 text-xs font-semibold capitalize transition-all"
              style={{background:tab===t?'var(--orange)':'transparent',color:tab===t?'white':'var(--text-2)'}}>
              {t==='standings'?'📊 Standings':'🔨 Auction'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {thinking && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full"
              style={{background:'rgba(46,93,190,0.08)',border:'1px solid rgba(46,93,190,0.2)'}}>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 live-dot"/>
              <span className="text-xs font-semibold" style={{color:'#2E5DBE'}}>{thinking.teamShort}</span>
            </div>
          )}

          {/* Pause / Resume */}
          <button onClick={togglePause}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all hover:opacity-80"
            style={{
              background: state.session.isPaused?'rgba(27,110,84,0.10)':'rgba(30,94,71,0.08)',
              border:`1px solid ${state.session.isPaused?'rgba(27,110,84,0.30)':'rgba(30,94,71,0.20)'}`,
              color: state.session.isPaused?'#1B6E54':'var(--orange)',
            }}>
            {state.session.isPaused?'▶ Resume':'⏸ Pause'}
          </button>

          {/* Voice toggle */}
          <button onClick={()=>voice.setEnabled(v=>!v)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-sm transition-all hover:opacity-80"
            style={{
              background:voice.enabled?'var(--gold-bg)':'var(--bg-raised)',
              border:`1px solid ${voice.enabled?'rgba(138,94,18,0.25)':'var(--border)'}`,
              color:voice.enabled?'var(--gold)':'var(--text-3)',
            }}
            title={voice.enabled?'Mute commentary':'Enable commentary'}>
            {voice.enabled?'🔊':'🔇'}
            {voice.enabled&&voice.elAvail&&<span className="text-[9px] font-bold">AI</span>}
          </button>

          <Link href={`/game/${sessionId}/squad`}
            className="text-xs px-2.5 py-1.5 rounded-xl font-semibold transition-all hover:opacity-80 bg-white"
            style={{border:'1px solid var(--border-md)',color:'var(--text-2)',boxShadow:'var(--shadow-sm)'}}>
            Squads
          </Link>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* Left: live feed */}
        <aside className="hidden lg:flex flex-col w-64 border-r flex-shrink-0 overflow-hidden"
          style={{borderColor:'var(--border)'}}>
          <LiveFeed bids={state.recentBids} thinking={thinking}/>
        </aside>

        {/* Centre */}
        <main className="flex-1 flex flex-col overflow-y-auto min-w-0">
          {tab==='standings' ? (
            <StandingsTab teams={state.teams} squadsByTeam={squads}/>
          ) : (
            <>
              {state.session.isPaused && (
                <div className="mx-auto mt-4 px-5 py-3 rounded-2xl flex items-center gap-3 bg-white anim-fade-in"
                  style={{border:'1.5px solid rgba(30,94,71,0.30)',boxShadow:'var(--shadow-sm)'}}>
                  <span className="text-lg">⏸</span>
                  <div>
                    <p className="text-sm font-bold" style={{color:'var(--orange)'}}>Auction Paused</p>
                    <p className="text-xs" style={{color:'var(--text-3)'}}>Click Resume when you're ready to continue</p>
                  </div>
                  <button onClick={togglePause}
                    className="ml-4 px-4 py-1.5 rounded-xl text-xs font-bold text-white transition-all hover:opacity-90"
                    style={{background:'#1B6E54'}}>
                    Resume →
                  </button>
                </div>
              )}

              <div className="flex-1 flex flex-col items-center justify-center px-4 py-5 gap-4">
                <PlayerShowcase
                  currentPlayer={state.currentPlayer}
                  currentBid={state.currentBid}
                  currentBidderTeamId={state.currentBidderTeamId}
                  teams={state.teams}
                  timeLeft={state.session.isPaused?0:timeLeft}
                  selling={selling}
                  paused={state.session.isPaused}
                />
                <div className="w-full max-w-2xl">
                  <BidPanel
                    state={state}
                    userTeam={userTeam}
                    timeLeft={state.session.isPaused?0:timeLeft}
                    onBid={handleBid}
                    userSquad={userSquad}
                  />
                </div>
              </div>
            </>
          )}
        </main>

        {/* Right: teams */}
        <aside className="hidden md:flex flex-col w-52 border-l flex-shrink-0 overflow-hidden"
          style={{borderColor:'var(--border)'}}>
          <TeamPanel teams={state.teams} thinking={thinking}/>
        </aside>
      </div>
    </div>
  )
}
