import Groq from 'groq-sdk'
import type { PlayerData, AITeamConfig } from '../ipl/data'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export type SquadPlan = {
  mustHave: string[]    // player slugs — bid hard, up to 85% of tier cap
  wantToHave: string[]  // player slugs — bid moderately, up to 60% of tier cap
  avoid: string[]       // player slugs — skip unless price is very low
  targetRoles: { BATSMAN: number; BOWLER: number; ALL_ROUNDER: number; WICKET_KEEPER: number }
  budgetAllocation: { tier1: number; tier2: number; tier3: number; tier4: number }
  reasoning: string
}

export async function generateSquadPlan(
  team: AITeamConfig,
  players: PlayerData[],
  budget: number
): Promise<SquadPlan> {
  // Compact player list to fit in context window efficiently
  const playerList = players.map(p =>
    `${p.slug}|${p.name}|${p.role}|T${p.tier}|${p.country}|age${p.age}|form${p.recentForm}|₹${p.basePrice}Cr`
  ).join('\n')

  const prompt = `You are the Director of Cricket for ${team.name} planning strategy for the TATA IPL 2026 Mega Auction.

TEAM DNA:
${team.personality}
Budget: ₹${budget} Crore
Role priority: BAT ${Math.round(team.roleWeights.BATSMAN * 100)}% | BOWL ${Math.round(team.roleWeights.BOWLER * 100)}% | AR ${Math.round(team.roleWeights.ALL_ROUNDER * 100)}% | WK ${Math.round(team.roleWeights.WICKET_KEEPER * 100)}%
Prefer overseas players: ${team.preferOverseas} | Prefer youth (under 25): ${team.preferYouth}

FULL PLAYER POOL (slug|name|role|tier|country|age|form|basePrice):
${playerList}

Build a pre-auction squad plan. Respond with ONLY valid JSON:
{
  "mustHave": ["slug1","slug2","slug3","slug4","slug5"],
  "wantToHave": ["slug6","slug7","slug8","slug9","slug10","slug11","slug12","slug13","slug14","slug15"],
  "avoid": ["slugA","slugB","slugC","slugD","slugE"],
  "targetRoles": {"BATSMAN":4,"BOWLER":4,"ALL_ROUNDER":3,"WICKET_KEEPER":1},
  "budgetAllocation": {"tier1":40,"tier2":30,"tier3":20,"tier4":10},
  "reasoning": "One sentence encapsulating the team strategy"
}

Constraints:
- mustHave: exactly 5 players your team MUST win — bid aggressively (up to 85% of tier price cap)
- wantToHave: exactly 10 players you want but won't overpay for (up to 60% of tier cap)
- avoid: 5–20 players that genuinely don't fit your strategy (wrong role, too old, wrong style)
- targetRoles must sum to exactly 12
- budgetAllocation must sum to exactly 100
- Only use slugs that appear in the player pool above`

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are a cricket analytics expert. Return only valid JSON, no markdown fences.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 900,
      temperature: 0.7,
      response_format: { type: 'json_object' },
    })

    const text = completion.choices[0]?.message?.content ?? '{}'
    const plan = JSON.parse(text) as SquadPlan

    // Validate: only keep slugs that actually exist in the pool
    const validSlugs = new Set(players.map(p => p.slug))
    plan.mustHave   = (plan.mustHave   ?? []).filter(s => validSlugs.has(s)).slice(0, 5)
    plan.wantToHave = (plan.wantToHave ?? []).filter(s => validSlugs.has(s)).slice(0, 15)
    plan.avoid      = (plan.avoid      ?? []).filter(s => validSlugs.has(s))
    plan.reasoning  = plan.reasoning ?? ''

    console.log(`[Architect] ${team.name}: ${plan.mustHave.length} must-have, ${plan.wantToHave.length} want, ${plan.avoid.length} avoid. Strategy: ${plan.reasoning}`)
    return plan
  } catch (e) {
    console.error(`[Architect] Failed for ${team.name}:`, e)
    // Return a minimal fallback plan based on role weights
    return {
      mustHave: [],
      wantToHave: players
        .filter(p => p.tier <= 2 && p.recentForm >= 8.5)
        .slice(0, 10)
        .map(p => p.slug),
      avoid: [],
      targetRoles: { BATSMAN: 4, BOWLER: 4, ALL_ROUNDER: 3, WICKET_KEEPER: 1 },
      budgetAllocation: { tier1: 35, tier2: 30, tier3: 25, tier4: 10 },
      reasoning: 'Fallback plan — target high-form players.',
    }
  }
}
