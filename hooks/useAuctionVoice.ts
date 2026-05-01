'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

const ROLE_LABEL: Record<string, string> = {
  BATSMAN: 'Batsman', BOWLER: 'Bowler',
  ALL_ROUNDER: 'All-Rounder', WICKET_KEEPER: 'Wicket Keeper',
}

// ── Audio queue so announcements don't overlap ──────────────────────
type QueueItem = { text: string; rate: number; urgent: boolean }

async function playElevenLabs(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false
  try {
    const res = await fetch(`/api/tts?text=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(6000) })
    if (!res.ok) return false
    const buf   = await res.arrayBuffer()
    const ctx   = new (window.AudioContext || (window as never as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const src   = ctx.createBufferSource()
    src.buffer  = await ctx.decodeAudioData(buf)
    src.connect(ctx.destination)
    src.start()
    return new Promise<boolean>(resolve => {
      src.onended = () => { ctx.close(); resolve(true) }
    })
  } catch { return false }
}

function getBestWebSpeechVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()
  const priority = [
    // Microsoft Natural voices (Edge) — closest to human
    'Microsoft Ryan Online (Natural) - English (United Kingdom)',
    'Microsoft Aria Online (Natural) - English (United States)',
    'Microsoft Guy Online (Natural) - English (United States)',
    'Microsoft Clara Online (Natural) - English (Canada)',
    // Google voices (Chrome)
    'Google UK English Male',
    'Google UK English Female',
    'Google US English',
    // Apple (Safari/macOS)
    'Daniel (Enhanced)',
    'Samantha (Enhanced)',
    // Fallback any English
  ]
  for (const name of priority) {
    const v = voices.find(x => x.name === name)
    if (v) return v
  }
  return voices.find(v => v.lang.startsWith('en')) ?? null
}

async function playWebSpeech(text: string, rate: number): Promise<void> {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  return new Promise(resolve => {
    window.speechSynthesis.cancel()
    const utter   = new SpeechSynthesisUtterance(text)
    utter.rate    = rate
    utter.pitch   = 1.05
    utter.volume  = 1
    const voice   = getBestWebSpeechVoice()
    if (voice) utter.voice = voice
    utter.onend   = () => resolve()
    utter.onerror = () => resolve()
    window.speechSynthesis.speak(utter)
  })
}

export function useAuctionVoice() {
  const [enabled,   setEnabled]   = useState(true)
  const [elAvail,   setElAvail]   = useState<boolean | null>(null)  // null = checking
  const [speaking,  setSpeaking]  = useState(false)
  const queue     = useRef<QueueItem[]>([])
  const processing = useRef(false)
  const enabledRef = useRef(true)

  useEffect(() => { enabledRef.current = enabled }, [enabled])

  // Probe ElevenLabs on mount (silently)
  useEffect(() => {
    fetch('/api/tts?text=test', { signal: AbortSignal.timeout(3000) })
      .then(r => setElAvail(r.ok || r.status !== 503))
      .catch(() => setElAvail(false))
  }, [])

  // Load Web Speech voices
  useEffect(() => {
    if (typeof window === 'undefined') return
    const load = () => window.speechSynthesis.getVoices()
    load()
    window.speechSynthesis.onvoiceschanged = load
    return () => { window.speechSynthesis.cancel() }
  }, [])

  const runQueue = useCallback(async () => {
    if (processing.current || !queue.current.length) return
    if (!enabledRef.current) { queue.current = []; return }
    processing.current = true
    setSpeaking(true)
    const item = queue.current.shift()!

    // Try ElevenLabs first if available
    let done = false
    if (elAvail) done = await playElevenLabs(item.text)
    if (!done)    await playWebSpeech(item.text, item.rate)

    processing.current = false
    setSpeaking(false)
    setTimeout(runQueue, 200)
  }, [elAvail])

  const speak = useCallback((text: string, rate = 0.9, urgent = false) => {
    if (!enabledRef.current) return
    if (urgent) {
      queue.current = [{ text, rate, urgent }]
      if (typeof window !== 'undefined') window.speechSynthesis.cancel()
      processing.current = false
    } else {
      queue.current.push({ text, rate, urgent })
    }
    runQueue()
  }, [runQueue])

  // ── Announcement helpers (IPL commentator style) ─────────────────
  const announcePlayer = useCallback((name: string, role: string, country: string, tier: number) => {
    const pfx = tier === 1 ? 'A marquee player!' : tier === 2 ? 'An elite player!' : ''
    const roleWord = ROLE_LABEL[role] ?? role
    speak(`${pfx} Up for auction — ${name}, ${roleWord} from ${country}.`, 0.88, true)
  }, [speak])

  const announceBid = useCallback((teamName: string, amount: number) => {
    const cr = `${amount.toFixed(2)} Crore`
    const lines = [
      `${teamName} bids ${cr}!`,
      `${cr} on the table — from ${teamName}!`,
      `${teamName} raises to ${cr}!`,
      `And it's ${cr} — ${teamName}!`,
    ]
    speak(lines[Math.floor(Math.random() * lines.length)], 1.0)
  }, [speak])

  const announceUserBid = useCallback((amount: number) => {
    speak(`Your bid — ${amount.toFixed(2)} Crore!`, 0.92)
  }, [speak])

  const announceSold = useCallback((playerName: string, teamName: string, amount: number) => {
    speak(`SOLD! ${playerName} goes to ${teamName} for ${amount.toFixed(2)} Crore! Magnificent signing!`, 0.85, true)
  }, [speak])

  const announceUnsold = useCallback((playerName: string) => {
    speak(`${playerName} goes unsold. Moving on.`, 0.88, true)
  }, [speak])

  const announcePause = useCallback(() => {
    speak(`Auction paused. We'll be right back.`, 0.85, true)
  }, [speak])

  const announceResume = useCallback(() => {
    speak(`And we are back! Bidding resumes.`, 0.90, true)
  }, [speak])

  return {
    enabled, setEnabled, speaking,
    elAvail,  // expose so UI can show "ElevenLabs active" badge
    announcePlayer, announceBid, announceUserBid,
    announceSold, announceUnsold, announcePause, announceResume,
  }
}
