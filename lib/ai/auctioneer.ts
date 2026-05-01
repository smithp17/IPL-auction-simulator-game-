import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export type AuctioneerEventType =
  | 'player_enter'
  | 'bid'
  | 'user_bid'
  | 'bidding_war'
  | 'going_once'
  | 'going_twice'
  | 'sold'
  | 'unsold'
  | 'pause'
  | 'resume'

export type AuctioneerEvent = {
  type: AuctioneerEventType
  playerName?: string
  playerRole?: string
  playerCountry?: string
  playerTier?: number
  basePrice?: number
  teamName?: string
  team2Name?: string
  amount?: number
  bidCount?: number
}

const SYSTEM_PROMPT = `You are the live auctioneer at the TATA IPL 2026 Mega Auction — energetic, dramatic, authoritative.
Rules:
- ONE sentence only, max 20 words
- Use exclamation marks for excitement
- Always name the player and/or team when given
- Sound like a real IPL auction auctioneer: fast, sharp, punchy
- Vary your phrasing — never repeat the same opening twice
- CRITICAL: Write all names in normal Title Case — never ALL CAPS. Write "Virat Kohli" not "VIRAT KOHLI"
- CRITICAL: Never spell abbreviations with periods. Write "RCB" not "R.C.B." and "KL Rahul" not "K.L. Rahul"
- CRITICAL: For team short codes like RCB, CSK, MI — always write the full team name instead (Royal Challengers, Chennai Super Kings, Mumbai Indians, etc.)`

function buildPrompt(e: AuctioneerEvent): string {
  const role = e.playerRole?.replace('_', ' ').toLowerCase() ?? 'player'
  const tier = e.playerTier === 1 ? 'marquee star' : e.playerTier === 2 ? 'elite player' : role

  switch (e.type) {
    case 'player_enter':
      return `Introduce ${e.playerName}, a ${tier} from ${e.playerCountry}, base price ₹${e.basePrice} crore. One punchy auctioneer intro line.`

    case 'bid':
      return `${e.teamName} just bid ₹${e.amount} crore for ${e.playerName}. One excited auctioneer call.`

    case 'user_bid':
      return `The franchise owner (you) stepped in at ₹${e.amount} crore for ${e.playerName}. Acknowledge it dramatically in one line.`

    case 'bidding_war':
      return `${e.teamName} and ${e.team2Name ?? 'another franchise'} are in a heated war for ${e.playerName} — ${e.bidCount} bids at ₹${e.amount} crore! One tense auctioneer line.`

    case 'going_once':
      return `${e.playerName} going once to ${e.teamName} at ₹${e.amount} crore. Build tension — one line.`

    case 'going_twice':
      return `${e.playerName} going twice to ${e.teamName} at ₹${e.amount} crore! Last chance — one line.`

    case 'sold':
      return `${e.playerName} just SOLD to ${e.teamName} for ₹${e.amount} crore! Dramatic sold announcement, one line.`

    case 'unsold':
      return `${e.playerName} gets no bids and goes unsold. Brief, sympathetic auctioneer line.`

    case 'pause':
      return `The auction is being paused briefly. One calm auctioneer announcement.`

    case 'resume':
      return `The auction is resuming. One energetic auctioneer line to get the crowd going.`

    default:
      return `Generate a brief IPL auction commentary line.`
  }
}

export async function generateAuctioneerLine(event: AuctioneerEvent): Promise<string> {
  const completion = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildPrompt(event) },
    ],
    max_tokens: 60,
    temperature: 0.95,
  })
  return completion.choices[0]?.message?.content?.trim() ?? ''
}
