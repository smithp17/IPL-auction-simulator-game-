import { GoogleGenerativeAI } from '@google/generative-ai'
import type { SquadPlan } from './architect'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export function getBidIncrement(currentBid: number): number {
  if (currentBid < 1)  return 0.25
  if (currentBid < 3)  return 0.5
  if (currentBid < 7)  return 0.75
  if (currentBid < 12) return 1
  if (currentBid < 18) return 1.5
  if (currentBid < 25) return 2
  return 2.5
}

// Hard spending ceiling per tier — absolute maximum any team should ever pay
export const TIER_PRICE_CAP: Record<number, number> = {
  1: 21,   // Marquee: Virat/Bumrah type — realistic IPL ceiling ~₹21Cr
  2: 13,   // Elite: top domestic/good overseas — max ~₹13Cr
  3: 5.5,  // Standard — max ~₹5.5Cr
  4: 2,    // Budget — max ~₹2Cr
}

// How much budget to keep in reserve (for future players)
export const BUDGET_RESERVE_CR = 22

function squadSummary(roles: string[]): string {
  const c: Record<string, number> = { BATSMAN: 0, BOWLER: 0, ALL_ROUNDER: 0, WICKET_KEEPER: 0 }
  roles.forEach(r => { c[r] = (c[r] || 0) + 1 })
  const total = roles.length
  return `${c.BATSMAN} BAT · ${c.BOWLER} BOWL · ${c.ALL_ROUNDER} AR · ${c.WICKET_KEEPER} WK  (${total}/25 players)`
}

function playerBlock(p: {
  name: string; age: number; country: string; role: string
  batMatches: number; batRuns: number; batAvg: number; batSR: number
  bowlWickets: number; bowlAvg: number; bowlEcon: number
  recentForm: number; prevTeam?: string | null; basePrice: number; tier: number
}): string {
  const tl = ['', 'MARQUEE', 'ELITE', 'STANDARD', 'BUDGET']
  const lines = [
    `${p.name} (${p.country}, ${p.age}y) — ${p.role.replace('_',' ')} [${tl[p.tier]}]`,
    `Form: ${p.recentForm}/10 | Prev: ${p.prevTeam || 'N/A'} | Base: ₹${p.basePrice}Cr`,
  ]
  if (p.batMatches > 0)
    lines.push(`Bat: ${p.batRuns}R / ${p.batMatches}M  Avg ${p.batAvg}  SR ${p.batSR}`)
  if (p.bowlWickets > 0)
    lines.push(`Bowl: ${p.bowlWickets}wkts  Avg ${p.bowlAvg}  Econ ${p.bowlEcon}`)
  return lines.join('\n')
}

export type AIBidDecision = { decision: 'BID' | 'PASS'; reasoning: string }

export async function getAIBidDecision(params: {
  teamName: string
  personality: string
  budget: number
  spent: number
  squadRoles: string[]
  player: {
    slug: string; name: string; age: number; country: string; role: string
    batMatches: number; batRuns: number; batAvg: number; batSR: number
    bowlWickets: number; bowlAvg: number; bowlEcon: number
    recentForm: number; prevTeam?: string | null; basePrice: number; tier: number
  }
  currentBid: number
  playerIndex: number
  totalPlayers: number
  squadPlan?: SquadPlan | null
}): Promise<AIBidDecision> {
  const remaining = params.budget - params.spent
  const nextBid = parseFloat((params.currentBid + getBidIncrement(params.currentBid)).toFixed(2))
  const tierCap = TIER_PRICE_CAP[params.player.tier] ?? 3
  const playersLeft = params.totalPlayers - params.playerIndex
  const budgetAfter = remaining - nextBid
  const minReserve = Math.min(BUDGET_RESERVE_CR, playersLeft * 0.4)

  // Determine this player's priority from the squad plan
  const slug = params.player.slug
  const isMustHave   = params.squadPlan?.mustHave.includes(slug)   ?? false
  const isWanted     = params.squadPlan?.wantToHave.includes(slug) ?? false
  const isAvoid      = params.squadPlan?.avoid.includes(slug)      ?? false

  // Adjusted ceiling: mustHave → 85% of cap, wanted → 60%, others → standard checks
  const effectiveCap = isMustHave ? tierCap * 0.85 : isWanted ? tierCap * 0.60 : tierCap

  if (nextBid > effectiveCap)
    return { decision: 'PASS', reasoning: `Price ₹${nextBid}Cr exceeds ${isMustHave ? 'must-have' : 'planned'} ceiling ₹${effectiveCap.toFixed(1)}Cr.` }
  if (budgetAfter < minReserve)
    return { decision: 'PASS', reasoning: `Need to reserve ₹${minReserve.toFixed(0)}Cr for ${playersLeft} remaining players.` }

  // Hard skip for avoid list (unless price is near base)
  if (isAvoid && nextBid > params.player.basePrice * 1.5)
    return { decision: 'PASS', reasoning: 'Not in pre-auction plan — skipping.' }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  // Squad plan context injected into prompt
  const planContext = isMustHave
    ? `⚡ PRE-AUCTION PRIORITY: This player is on your MUST-HAVE list. Your team specifically targeted them. Bid aggressively.`
    : isWanted
    ? `✅ PRE-AUCTION INTEREST: This player is on your WANT list. Bid if price is reasonable.`
    : isAvoid
    ? `❌ PRE-AUCTION SKIP: This player is on your AVOID list. Only bid if price is far below base.`
    : `ℹ️ This player was not in your pre-auction plan. Decide based on squad needs only.`

  const prompt = `You are the auction director for ${params.teamName} in the IPL Mega Auction.

FRANCHISE IDENTITY:
${params.personality}

PRE-AUCTION SQUAD PLAN (generated before auction started):
${planContext}
${params.squadPlan?.reasoning ? `Overall strategy: ${params.squadPlan.reasoning}` : ''}

YOUR FINANCES:
Remaining budget: ₹${remaining.toFixed(2)}Cr  |  Spent: ₹${params.spent.toFixed(2)}Cr
Squad: ${squadSummary(params.squadRoles)}
Players still in pool: ~${playersLeft}

PLAYER UP FOR BID:
${playerBlock(params.player)}

CURRENT BID: ₹${params.currentBid.toFixed(2)}Cr
NEXT BID WOULD BE: ₹${nextBid.toFixed(2)}Cr
YOUR PLANNED CEILING FOR THIS PLAYER: ₹${effectiveCap.toFixed(1)}Cr

REALISTIC IPL MARKET RATES:
• Tier 1 Marquee: ₹14–21 Cr  • Tier 2 Elite: ₹5–13 Cr
• Tier 3 Standard: ₹0.75–5.5 Cr  • Tier 4 Budget: ₹0.3–2 Cr

Respond with ONLY valid JSON, no markdown:
{"decision":"BID","reasoning":"<12 words max reason>"}
OR
{"decision":"PASS","reasoning":"<12 words max reason>"}`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text().trim()
    const m = text.match(/\{[\s\S]*?\}/)
    if (!m) throw new Error('no json')
    const d = JSON.parse(m[0]) as AIBidDecision
    if (d.decision !== 'BID' && d.decision !== 'PASS') d.decision = 'PASS'
    return d
  } catch {
    // Heuristic fallback
    const roleCount = params.squadRoles.filter(r => r === params.player.role).length
    const fits = roleCount < 4 && params.player.recentForm >= 7
    const value = nextBid <= tierCap * 0.65
    return fits && value
      ? { decision: 'BID', reasoning: 'Good fit, fair price.' }
      : { decision: 'PASS', reasoning: 'Role covered or price too high.' }
  }
}
