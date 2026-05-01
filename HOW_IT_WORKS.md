# How This Project Works — Complete Guide

---

## What is this app?

An **AI-powered IPL Mega Auction game** — but more than a game. It is an **agentic AI platform** where multiple AI agents plan strategies, make real-time decisions, narrate events, and coordinate with each other autonomously. You create a franchise and compete against 9 AI-powered teams across 153 real players.

---

## Why Is This an Agentic AI App?

Most "AI apps" make a single API call and show the result. This app has **multiple AI agents** that:

- **Plan ahead** before the auction starts (Squad Architect Agent)
- **Make autonomous decisions** repeatedly throughout the auction (Bid Decision Agent)
- **Narrate events** in real-time based on what actually happened (Auctioneer Agent)
- **Remember context** — each team's plan, squad state, budget — across every decision

That is what makes it agentic: AI is not answering one question. It is running a continuous loop of observe → reason → act for every player, for every team, for the entire auction.

---

## The Three AI Agents

### 1. Squad Architect Agent
**When:** Runs once, in the background, immediately after you click "Begin Auction"
**Model:** Groq Llama 3.3-70B
**File:** `lib/ai/architect.ts`

What it does:
- Reads all 153 players and each AI team's personality, role preferences, and budget
- Generates a structured **pre-auction squad plan** for each of the 9 AI teams
- Plan contains: 5 must-have targets, 10 wanted players, a list of players to avoid, and a one-sentence strategy
- Saves the plan to the database — it persists for the whole auction

Why it matters: Without this, every AI bid is a cold, isolated decision. With it, Mumbai Indians might target 5 specific all-rounders at the start, fight hard for them, and save budget when those players are gone. That is real strategy, not random behaviour.

```
Begin Auction clicked
  └── startAuction() activates first player immediately (no delay for user)
  └── planAllAITeams() fires in background for all 9 teams
        └── For each team: calls Groq with full player pool + team DNA
        └── Groq returns: { mustHave: [...], wantToHave: [...], avoid: [...] }
        └── Plan saved to game_teams.squadPlan (JSON column in DB)
        └── Ready within ~15 seconds — before any team needs to bid
```

---

### 2. Bid Decision Agent
**When:** Runs for every eligible AI team, for every player up for auction
**Model:** Google Gemini 1.5 Flash
**Files:** `lib/ai/gemini.ts`, `lib/ai/bidder.ts`

What it does:
- Receives the current player's stats, the team's remaining budget, current squad composition, current bid price, and — crucially — the team's **squad plan from Agent 1**
- Checks if the player is a must-have, wanted, or on the avoid list
- Adjusts the effective bid ceiling accordingly (must-have → 85% of tier cap, wanted → 60%, avoid → skip)
- Sends a rich prompt to Gemini: team personality + squad plan context + player stats + financial state
- Gemini replies: `{"decision": "BID", "reasoning": "Fills our pace gap at fair price"}`
- Hard pre-checks happen before Gemini is called (saves API calls when outcome is obvious)

Why it matters: The plan from Agent 1 directly shapes Agent 2's decisions. CSK will fight hard for their must-haves and walk away from their avoid list. Without the plan, every team bids randomly. With it, they behave like real franchises with a strategy.

```
Per player, per AI team:
  bidder.ts
  ├── Checks: is bid > tier cap? is budget too low? → PASS immediately (no Gemini call)
  ├── Looks up team's squadPlan from DB
  ├── Checks: is this player mustHave / wantToHave / avoid?
  ├── Sets effective ceiling: mustHave=85%, wanted=60%, avoid=skip
  ├── Builds prompt: personality + plan context + stats + finances
  ├── Calls Gemini → BID or PASS
  └── If BID: places bid with 3.5–5.5s human-like delay
```

---

### 3. Auctioneer Agent (Hybrid)
**When:** Runs on every game event in real-time
**Model:** Groq Llama 3.1-8B (for marquee player intros only), templates for all other events
**Files:** `lib/ai/auctioneer.ts`, `hooks/useAuctioneer.ts`

What it does:
- For **marquee player introductions** (Tier 1): calls Groq to generate a creative, unique intro line
- For all **bid events, sold, unsold, going-once, going-twice**: uses a smart template system with 5–8 variations per event type — 100% accurate, instantaneous, no hallucination possible
- Speaks everything via Web Speech API (browser built-in, no external TTS cost)
- Cleans all text before speaking: expands abbreviations (RCB → Royal Challengers), fixes ALL-CAPS words that would be spelled out letter by letter

Why the hybrid approach: Groq is creative but doesn't know real-time game state. If you ask it "describe this bid" it might invent teams that haven't bid. Templates use actual data — exact team name, exact amount — so commentary is always factually correct.

```
Event fires (bid placed, player sold, timer low, etc.)
  ├── bid / sold / unsold / going-once → pick random template, fill in real data → speak
  └── player_enter (Tier 1 only) → call Groq → creative one-line intro → speak
        └── Falls back to template if Groq fails or is slow
```

---

## Full Project Structure

```
AuctionMaker/
│
├── server.js                    ← Single process running Next.js + Socket.IO together
│                                   Reason: Socket.IO needs a persistent Node server;
│                                   Next.js alone only handles stateless HTTP
│
├── prisma/schema.prisma         ← Database blueprint — single source of truth for all tables
│                                   Reason: Prisma generates TypeScript types from this file,
│                                   so the DB schema and app code stay in sync automatically
│
├── .env                         ← API keys and DB connection string (never committed to git)
│
├── app/                         ← Next.js App Router — each folder is a URL
│   ├── page.tsx                 → Landing page
│   ├── setup/page.tsx           → Team creation form
│   ├── game/[sessionId]/
│   │   ├── page.tsx             → Main auction room (loads AuctionRoom component)
│   │   └── squad/page.tsx       → Post-auction squad viewer
│   │
│   └── api/                     ← API routes (server-side, never exposed to browser)
│       ├── game/setup/          → Creates game session + 10 teams + shuffles 153 players
│       ├── game/[id]/state/     → Returns full current game state (called every 4s as fallback)
│       ├── game/[id]/bid/       → Handles user bid + triggers AI bidding after 3.5s delay
│       ├── game/[id]/sell/      → Called when timer expires — finalises sale, loads next player
│       ├── game/[id]/start/     → Activates first player + fires Squad Architect in background
│       ├── game/[id]/pause/     → Freezes timer (saves remaining ms to DB)
│       ├── game/[id]/resume/    → Restores timer from saved ms
│       ├── game/[id]/squad/     → Returns all 10 teams' purchased players with stats
│       ├── auctioneer/          → Calls Groq for marquee player intro lines
│       └── player-image/        → Proxies ESPN Cricinfo player photos (bypasses hotlink block)
│
├── components/game/             ← UI pieces — all receive state via props, emit via callbacks
│   ├── AuctionRoom.tsx          → Master orchestrator: manages Socket.IO, state, all hooks
│   │                               Connects every component. Single source of truth for UI state.
│   ├── PlayerShowcase.tsx       → Centre card: player photo, career stats, countdown ring,
│   │                               price-to-cap bar, value badge (Great Value / Top Dollar)
│   ├── TeamPanel.tsx            → Right sidebar: all 10 teams, budget bars, overseas counter,
│   │                               "thinking" dots when AI is evaluating
│   ├── BidPanel.tsx             → Bottom bar: your team logo, budget bar, BID button,
│   │                               squad needs meter (shows what roles you still need)
│   ├── LiveFeed.tsx             → Left sidebar: scrolling bid history for current player only
│   │                               (resets automatically when player changes)
│   ├── StandingsTab.tsx         → Live standings view accessible via header tab
│   └── SquadView.tsx            → Final squad viewer at /game/{id}/squad
│
├── lib/
│   ├── ipl/
│   │   ├── data.ts              → 153 real IPL players with career stats + 9 AI team configs
│   │   │                           This is the single source of truth for all player/team data.
│   │   │                           Tier 1–4 determines bidding behaviour and price caps.
│   │   └── images.ts            → Player image URLs, team logo URLs, SVG avatar generator
│   │                               Three-tier fallback: ESPN proxy → SVG avatar → initials
│   │
│   ├── ai/
│   │   ├── architect.ts         ← AGENT 1: Squad Architect
│   │   │                           Groq Llama 3.3-70B generates pre-auction squad plans.
│   │   │                           Returns: mustHave[], wantToHave[], avoid[], reasoning
│   │   │
│   │   ├── gemini.ts            ← AGENT 2: Bid Decision (core logic)
│   │   │                           Builds Gemini prompt incorporating squad plan context.
│   │   │                           Hard price caps enforced before calling Gemini.
│   │   │                           Returns: { decision: BID|PASS, reasoning: string }
│   │   │
│   │   ├── bidder.ts            ← AGENT 2: Bid Decision (orchestration)
│   │   │                           Runs bidding loop: fetches eligible teams, filters by budget,
│   │   │                           calls Gemini per team, places bids with human-like delays,
│   │   │                           emits Socket.IO events after each bid
│   │   │
│   │   └── auctioneer.ts        ← AGENT 3: Auctioneer (Groq calls only)
│   │                               Only handles marquee player intro generation.
│   │                               All other commentary uses templates in useAuctioneer.ts
│   │
│   └── db/
│       └── ipl.ts               ← All database operations (Prisma queries)
│                                   ensurePlayersSeeded, createGameSession, startAuction,
│                                   getFullSessionState, placeBid (serializable transaction),
│                                   sellCurrentPlayer, getSessionTeams
│
└── hooks/
    └── useAuctioneer.ts         ← AGENT 3: Auctioneer (client side)
                                     Template bank with 5–8 variations per event type.
                                     Calls /api/auctioneer only for Tier 1 player intros.
                                     Manages speech queue so voices never overlap.
                                     Cleans text before speaking (expands RCB → Royal Challengers)
```

---

## The 5 Database Tables

| Table | What it stores | Key fields |
|-------|---------------|------------|
| `game_sessions` | One row per game | status, currentBid, currentBidderTeamId, bidEndsAt, isPaused |
| `game_teams` | 10 teams per game | budget, spent, personality, **squadPlan** (JSON — the architect's plan) |
| `ipl_players` | 153 players — created once, reused across all games | slug, role, tier, stats, basePrice |
| `session_players` | Each player's status in this specific game | status (PENDING/ACTIVE/SOLD/UNSOLD), soldPrice, teamId |
| `bid_history` | Every bid ever placed | amount, teamId, sessionPlayerId, isAI, aiReasoning |

---

## Step-by-Step Game Flow

```
1. USER visits /
   → Landing page with 9 AI team logos

2. USER clicks "Start Auction" → /setup
   → Types team name, picks colour → POST /api/game/setup
   → Server creates: 1 session + 10 teams + 153 players shuffled by tier
   → Session ID saved to localStorage → redirects to /game/{id}

3. USER sees SETUP screen → clicks "Begin Auction"
   → POST /api/game/{id}/start
   → First player marked ACTIVE, 20-second timer starts
   → Socket emits → all clients update
   → [BACKGROUND] Squad Architect runs for all 9 AI teams (~15 seconds)
        Each team gets: mustHave[5], wantToHave[10], avoid[], reasoning

4. AUCTION LOOP (repeats for all 153 players):

   a. Player card appears
      → Auctioneer announces: "Next up — Virat Kohli! Base price ₹2 crore!"
      → (Tier 1: Groq generates unique creative intro)
      → (Tier 2–4: template picked randomly)

   b. AI teams evaluate (3.5s after any bid, or on player start)
      → bidder.ts: picks up to 3 eligible teams
      → Each team: load squadPlan from DB → check priority → call Gemini
      → Gemini sees: team personality + plan context + player stats + budget
      → Teams that say BID place bids with 3.5–5.5s delays
      → Each bid: Socket emits → LiveFeed updates → Auctioneer speaks

   c. USER can bid anytime (or press Spacebar)
      → POST /api/game/{id}/bid
      → Serializable DB transaction (prevents two bids at same price)
      → Socket emits to all → toast shows "Bid placed — ₹X Cr"
      → 3.5s delay before AI responds (so user sees their bid first)

   d. "Going once" at 7 seconds → "Going twice" at 3 seconds
      → Auctioneer announces using real bidder name and exact amount

   e. Timer hits 0 → POST /api/game/{id}/sell
      → Winner's budget updated, player marked SOLD
      → "SOLD! Kohli goes to Royal Challengers for ₹18 crore!"
      → Next player loads → loop repeats

5. All players done → session status = ENDED
   → Summary screen → "View All Squads" → /game/{id}/squad
```

---

## How Real-Time Works

```
server.js runs ONE Node.js process with two systems inside:
  ├── Next.js  → handles all HTTP: page loads, API routes
  └── Socket.IO → handles all WebSocket: live bid updates, AI thinking dots

Why one process? Socket.IO needs a persistent connection. If Next.js ran
alone (serverless), the connection would close after every request.

Event flow when a bid happens:
  Browser → POST /api/game/{id}/bid   (HTTP)
    └── DB transaction updates currentBid
    └── global.io.emit('auction:bid', data)   (WebSocket)
          └── Every browser in that session receives it instantly
          └── LiveFeed updates, TeamPanel updates, PlayerShowcase updates
          └── Auctioneer speaks the bid

Fallback: UI polls GET /api/game/{id}/state every 4 seconds.
If a socket message is ever missed, the state catches up within 4 seconds.
```

---

## How Concurrent Bidding Is Handled

Two bids arriving at the exact same millisecond cannot both register:

```
placeBid() uses a PostgreSQL SERIALIZABLE transaction:
  ├── Reads current bid inside the transaction
  ├── Updates ONLY if currentBid still matches what we read
  │     WHERE id = sessionId AND currentBid = $readValue
  ├── If another bid snuck in first → updateMany returns count=0 → error thrown
  └── Caller retries or skips — only one bid wins
```

This is why you never see two bids at the same amount, even with 10 clients active.

---

## Price Cap System

AI teams never exceed these ceilings regardless of what Gemini says:

| Tier | Type | Hard Cap | Must-Have Cap (85%) | Wanted Cap (60%) |
|------|------|----------|--------------------|--------------------|
| 1 | Marquee | ₹21 Cr | ₹17.85 Cr | ₹12.6 Cr |
| 2 | Elite | ₹13 Cr | ₹11.05 Cr | ₹7.8 Cr |
| 3 | Standard | ₹5.5 Cr | ₹4.68 Cr | ₹3.3 Cr |
| 4 | Budget | ₹2 Cr | ₹1.7 Cr | ₹1.2 Cr |

The cap is enforced **before** Gemini is called — no wasted API call if price is already over limit.

---

## Technology Stack and Why Each Was Chosen

| Technology | Role | Why |
|-----------|------|-----|
| **Next.js 15** | Pages + API routes | Single framework for frontend and backend. App Router handles routing automatically. |
| **Socket.IO** | Real-time events | Persistent WebSocket connection — all 10 clients update simultaneously without polling. |
| **PostgreSQL** | Database | Relational DB with ACID transactions — critical for the serializable bid lock. |
| **Prisma** | DB client | Generates TypeScript types from schema. Write queries in TypeScript, not raw SQL. Schema is single source of truth. |
| **Google Gemini 1.5 Flash** | Bid decisions | Fast, cheap, good reasoning. Receives structured prompts and returns structured JSON. |
| **Groq Llama 3.3-70B** | Squad planning + intros | Free, very fast (~1s), large context window (handles full 153-player list). Used where quality matters most. |
| **Web Speech API** | Voice commentary | Browser-native, free, works offline. No external TTS cost. |
| **Rajdhani font** | Display headings | Condensed, sporty — matches IPL broadcast aesthetic. |

---

## What Makes It Agentic — Summary

| Property | How This App Has It |
|----------|-------------------|
| **Autonomy** | 9 AI teams make hundreds of independent decisions without human input |
| **Planning** | Squad Architect generates a multi-step strategy before the auction starts |
| **Memory** | Squad plan persists in DB; every bid decision references prior context |
| **Tool use** | Agents call the database, check price caps, read squad state as "tools" |
| **Multi-agent** | Three distinct agents (Architect, Bid Decision, Auctioneer) with different roles and models |
| **Real-time loop** | Agents observe game state → reason → act → state changes → repeat |
| **Coordination** | Agent 1's output directly shapes Agent 2's decisions (plan flows downstream) |
