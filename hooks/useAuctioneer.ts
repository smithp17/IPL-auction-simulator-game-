'use client'
import { useRef, useState, useCallback } from 'react'

// ── Template banks — indexed by event type ─────────────────────────────────
const T = {
  bid: [
    '{team} step in at ₹{amount} crore!',
    'There it is — {team} bid ₹{amount} crore!',
    '{team} make their move! ₹{amount} crore on the table!',
    '{team} are not letting this one go — ₹{amount} crore!',
    'And {team} raise it to ₹{amount} crore!',
    '{team} counter at ₹{amount} crore! The heat is on!',
    'Up goes the paddle from {team} — ₹{amount} crore!',
  ],
  user_bid: [
    'The franchise owner steps in at ₹{amount} crore!',
    'Your bid — ₹{amount} crore! Will they come back?',
    '₹{amount} crore from the floor! Bold move!',
    'You raise it to ₹{amount} crore — ball is in their court!',
    "Owner's bid — ₹{amount} crore on {player}!",
  ],
  bidding_war: [
    '{team} fires back — ₹{amount} crore! This is a war!',
    'What a contest! {team} not backing down — ₹{amount} crore!',
    '{team} refuse to yield — ₹{amount} crore and counting!',
    'Incredible scenes! {team} go ₹{amount} crore!',
    '{team} will not be outbid — ₹{amount} crore!',
  ],
  player_enter: [
    'Next up — {player}, the {role} from {country}! Base price ₹{base} crore!',
    'Ladies and gentlemen — {player}! A {role} with a base of ₹{base} crore!',
    "{player} takes the stage! {country}'s finest {role}. Bidding opens at ₹{base} crore!",
    'Here comes {player} — {role}, {country}. Who opens at ₹{base} crore?',
    'The wait is over — {player} is up for auction! Base price ₹{base} crore!',
  ],
  player_enter_marquee: [
    "And now — the moment you've been waiting for! {player}! Bidding starts at ₹{base} crore!",
    'A marquee name steps forward — {player}! The room goes quiet. ₹{base} crore to open!',
    '{player} — one of the finest in the world! Base price ₹{base} crore. Who wants them?',
    'Ladies and gentlemen — {player}! This is what auctions are made for! ₹{base} crore!',
  ],
  going_once: [
    'Going once to {team} at ₹{amount} crore… any takers?',
    '{team} leading at ₹{amount} crore — going once!',
    'The clock is ticking — going once to {team}!',
    'Last chance! Going once at ₹{amount} crore to {team}!',
  ],
  going_twice: [
    'Going twice! {team} at ₹{amount} crore — anyone?',
    'Almost done — going twice to {team}! Final warning!',
    'The hammer is ready — going twice to {team}!',
    '{team} about to seal this deal at ₹{amount} crore — going twice!',
  ],
  sold: [
    'SOLD! {player} goes to {team} for ₹{amount} crore!',
    'The hammer falls! {player} is a {team} player for ₹{amount} crore!',
    '{player} — SOLD to {team}! ₹{amount} crore! What a buy!',
    'Done deal! {team} land {player} at ₹{amount} crore!',
    'And {player} heads to {team}! ₹{amount} crore — excellent signing!',
    'SOLD to {team}! {player} for ₹{amount} crore — the crowd erupts!',
  ],
  unsold: [
    '{player} goes unsold. A surprising result!',
    'No takers for {player} — unsold! The franchises will think twice.',
    '{player} passes through without a bid. Remarkable!',
    "Unsold! {player} doesn't find a home today.",
  ],
  pause: [
    "We're taking a short break — the auction resumes shortly!",
    'A brief pause in proceedings. Stand by!',
    "The auction is paused. We'll be back in a moment.",
  ],
  resume: [
    'And we are back! Let the bidding continue!',
    'The auction resumes — paddles at the ready!',
    "We're live again! Back to the action!",
  ],
}

function pick<K extends keyof typeof T>(key: K, vars: Record<string, string | number> = {}): string {
  const arr = T[key] as string[]
  let line = arr[Math.floor(Math.random() * arr.length)]
  for (const [k, v] of Object.entries(vars)) {
    line = line.replaceAll(`{${k}}`, String(v))
  }
  return line
}

// Expand team abbreviations so TTS doesn't spell them letter by letter
const TEAM_EXPAND: Record<string, string> = {
  'RCB':'Royal Challengers','CSK':'Chennai Super Kings','MI':'Mumbai Indians',
  'KKR':'Kolkata Knight Riders','DC':'Delhi Capitals','RR':'Rajasthan Royals',
  'SRH':'Sunrisers Hyderabad','PBKS':'Punjab Kings','LSG':'Lucknow Super Giants',
  'GT':'Gujarat Titans',
}

function cleanForSpeech(text: string): string {
  let out = text
  for (const [abbr, full] of Object.entries(TEAM_EXPAND)) {
    out = out.replace(new RegExp(`\\b${abbr}\\b`, 'g'), full)
  }
  // Convert stray ALL-CAPS words (3+ letters) to Title Case
  out = out.replace(/\b[A-Z]{3,}\b/g, w => w[0] + w.slice(1).toLowerCase())
  // Remove periods inside abbreviations like K.L.
  out = out.replace(/\b([A-Z])\.([A-Z])\./g, '$1$2')
  return out
}

// Groq is ONLY used for player introductions — a one-shot creative line where accuracy matters less
async function groqPlayerIntro(playerName: string, role: string, country: string, tier: number, basePrice: number): Promise<string | null> {
  try {
    const res = await fetch('/api/auctioneer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'player_enter', playerName, playerRole: role, playerCountry: country, playerTier: tier, basePrice }),
    })
    const { line } = await res.json()
    return line ? cleanForSpeech(line) : null
  } catch {
    return null
  }
}

export function useAuctioneer() {
  const [enabled, setEnabled] = useState(true)
  const enabledRef = useRef(true)

  const queueRef     = useRef<string[]>([])
  const speakingRef  = useRef(false)

  const bidCountRef      = useRef(0)
  const lastBidTeamRef   = useRef('')
  const currentBidderRef = useRef('')
  const currentPlayerRef = useRef({ name: '', role: '', basePrice: 0 })

  const toggle = useCallback((fn: (v: boolean) => boolean) => {
    setEnabled(prev => {
      const next = fn(prev)
      enabledRef.current = next
      if (!next) { speechSynthesis?.cancel(); queueRef.current = [] }
      return next
    })
  }, [])

  // ── Speech queue ──────────────────────────────────────────────────
  function processQueue() {
    if (queueRef.current.length === 0) { speakingRef.current = false; return }
    if (!enabledRef.current) { queueRef.current = []; speakingRef.current = false; return }
    speakingRef.current = true
    const text = queueRef.current.shift()!
    const u = new SpeechSynthesisUtterance(text)
    u.rate   = 1.05
    u.pitch  = 1.0
    u.volume = 1.0
    const voices = speechSynthesis.getVoices()
    const preferred = voices.find(v => v.lang.startsWith('en') &&
      (v.name.includes('Daniel') || v.name.includes('Google UK') || v.name.includes('Karen')))
      ?? voices.find(v => v.lang.startsWith('en'))
    if (preferred) u.voice = preferred
    u.onend  = () => setTimeout(processQueue, 100)
    u.onerror = () => setTimeout(processQueue, 100)
    speechSynthesis.speak(u)
  }

  function enqueue(text: string) {
    if (!enabledRef.current || !text) return
    queueRef.current.push(text)
    if (!speakingRef.current) processQueue()
  }

  // ── Public API ────────────────────────────────────────────────────
  return {
    enabled,
    setEnabled: toggle,
    elAvail: false,

    announcePlayer: (name: string, role: string, country: string, tier: number, basePrice?: number) => {
      bidCountRef.current = 0
      lastBidTeamRef.current = ''
      currentBidderRef.current = ''
      currentPlayerRef.current = { name, role, basePrice: basePrice ?? 0 }
      speechSynthesis?.cancel()
      queueRef.current = []

      const base = basePrice ?? 0
      const roleLabel = role.replace('_', ' ').toLowerCase()

      if (tier === 1) {
        // For marquee players: try Groq first for a richer intro, fall back to template
        groqPlayerIntro(name, role, country, tier, base).then(line => {
          enqueue(line ?? cleanForSpeech(pick('player_enter_marquee', { player: name, base })))
        })
      } else {
        enqueue(cleanForSpeech(pick('player_enter', { player: name, role: roleLabel, country, base })))
      }
    },

    announceBid: (teamName: string, amount: number) => {
      bidCountRef.current++
      const count = bidCountRef.current
      const prevTeam = lastBidTeamRef.current
      lastBidTeamRef.current = teamName
      currentBidderRef.current = teamName

      // Narrate first bid, then every 3rd, and always when it looks like a war
      if (count === 1 || count % 3 === 0 || count >= 5) {
        const type = count >= 5 && prevTeam && prevTeam !== teamName ? 'bidding_war' : 'bid'
        enqueue(cleanForSpeech(pick(type, { team: teamName, amount: amount.toFixed(2) })))
      }
    },

    announceUserBid: (amount: number) => {
      currentBidderRef.current = 'You'
      enqueue(cleanForSpeech(pick('user_bid', {
        amount: amount.toFixed(2),
        player: currentPlayerRef.current.name,
      })))
    },

    announceGoingOnce: (team: string, amount: number) => {
      enqueue(cleanForSpeech(pick('going_once', { team, amount: amount.toFixed(2) })))
    },

    announceGoingTwice: (team: string, amount: number) => {
      enqueue(cleanForSpeech(pick('going_twice', { team, amount: amount.toFixed(2) })))
    },

    announceSold: (playerName: string, teamName: string, amount: number) => {
      speechSynthesis?.cancel()
      queueRef.current = []
      enqueue(cleanForSpeech(pick('sold', { player: playerName, team: teamName, amount: amount.toFixed(2) })))
    },

    announceUnsold: (playerName: string) => {
      enqueue(cleanForSpeech(pick('unsold', { player: playerName })))
    },

    announcePause:  () => enqueue(pick('pause')),
    announceResume: () => enqueue(pick('resume')),
  }
}
