# IPL Auction AI — Agentic Bid. Build. Win.

A production-grade, real-time IPL Mega Auction simulation powered by **three AI agents**. You own one franchise and compete against **9 AI-powered teams** — each with its own pre-planned strategy, bidding logic, and live voice narration. Built with Next.js, Socket.IO, PostgreSQL, Google Gemini, and Groq.

---

## What Makes This Agentic

Most AI apps make a single API call. This app runs a **continuous multi-agent pipeline** throughout the auction:

| Agent | Model | Role |
|-------|-------|------|
| **Squad Architect** | Groq Llama 3.3-70B | Generates a pre-auction squad plan for each AI team before bidding starts — must-have targets, wanted players, avoid list |
| **Bid Decision** | Google Gemini 1.5 Flash | Called per player per team — uses the squad plan + live squad state + budget to decide BID or PASS |
| **Auctioneer** | Groq Llama 3.1-8B + templates | Narrates every event in real-time — Groq for marquee intros, deterministic templates for bids/sold/unsold |

---

## Features

### Core Game
- **10 franchises** — you control one, AI controls the other nine
- **153 real IPL players** with authentic career stats (runs, avg, SR, wickets, economy, BBI)
- **₹100 Crore budget** per team — realistic IPL auction economics
- **Hard price ceilings per tier**: Marquee ≤ ₹21Cr · Elite ≤ ₹13Cr · Standard ≤ ₹5.5Cr · Budget ≤ ₹2Cr
- **20-second shot clock** per bid with auto-sell on expiry
- **Pause / Resume** — freeze the auction at any moment; timer state is preserved in the database
- **Spacebar to bid** — press Space anywhere to instantly raise the bid
- **Bid confirmation toast** — appears for 2.5s after your bid registers

### Squad Architect Agent
- Fires in the **background** immediately after auction starts — no delay for you
- Reads all 153 players and each team's personality, role preferences, and budget
- Generates a structured plan: **5 must-have targets** (bid up to 85% of tier cap), **10 wanted players** (60% cap), and an **avoid list**
- Plans are saved to the database and referenced by the Bid Decision agent for every player

### Bid Decision Agent (Gemini)
- Called for every eligible AI team, for every player
- Prompt includes: team personality + squad plan context + player stats + current bid + financial state
- Hard pre-checks happen before Gemini is called (saves API calls when outcome is obvious)
- Teams fight harder for must-haves and walk away from their avoid list

### Agentic Auctioneer
- **Going once** at 7 seconds · **Going twice** at 3 seconds with real bidder name and exact amount
- Template bank (5–8 variations per event type) ensures 100% accurate commentary — no hallucination
- Groq generates unique creative intros for Tier 1 marquee players only
- Text cleaned before speaking: expands abbreviations (RCB → Royal Challengers), fixes ALL-CAPS words

### AI Teams
| Team | Strategy | Style |
|------|----------|-------|
| Mumbai Indians | Balanced analytics, all-rounder focused | Balanced |
| Chennai Super Kings | Experience over youth, spin-friendly | Conservative |
| Royal Challengers Bangalore | Star batsmen at any cost | Aggressive |
| Kolkata Knight Riders | Spin-heavy, data-driven | Balanced |
| Delhi Capitals | Youth brigade, Indian talent | Balanced |
| Rajasthan Royals | Value hunters, analytics-first | Conservative |
| Sunrisers Hyderabad | Explosive openers, pace attack | Aggressive |
| Punjab Kings | Big hitters, match-winners | Aggressive |
| Lucknow Super Giants | Modern, balanced, budget-conscious | Balanced |

### Auction Mechanics
- **Optimistic-lock transactions** — serializable DB transactions prevent concurrent bids at the same amount
- **Real-time Socket.IO** — bids, AI thinking dots, sold/unsold events push instantly to all clients
- **3.5s user-first delay** — AI waits 3.5s before responding so you always see your bid first
- **Marquee-first ordering** — top-tier players open the auction
- **Max 2 AI bidding rounds per player** — prevents infinite wars

### UI
- **Dark IPL navy theme** — matches the IPL broadcast aesthetic (#0C1628 navy, #FF6B00 orange, #FFB800 gold)
- **Rajdhani font** — condensed, sporty display font used across all headings
- **Squad needs meter** in BidPanel — shows what roles you still need (e.g. "Need 1×WK, 2×BAT")
- **Value badge** on player card — Great Value / Fair Price / Premium / Top Dollar based on bid vs tier cap
- **Overseas counter** per team (e.g. 4P · 2O)
- **Live Standings tab** — all 10 franchises ranked by purse with role breakdown
- **Player images** — ESPN Cricinfo headshots proxied server-side; SVG avatar fallback
- **Circular countdown ring** — changes colour as timer runs low
- **Price-to-ceiling bar** — shows how close a bid is to the hard cap

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS, Rajdhani + Onest fonts |
| Real-time | Socket.IO (custom Node.js server) |
| Database | PostgreSQL + Prisma ORM |
| AI — Bid decisions | Google Gemini 1.5 Flash |
| AI — Squad planning + intros | Groq Llama 3.3-70B / 3.1-8B (free) |
| Voice | Web Speech API (browser built-in) |
| Auth | None — sessions stored in `localStorage` |

---

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/auction_db"
DIRECT_URL="postgresql://postgres:password@localhost:5432/auction_db"
GEMINI_API_KEY="your_gemini_api_key"
GROQ_API_KEY="your_groq_api_key"
NEXTAUTH_SECRET="any-random-string"
NEXTAUTH_URL="http://localhost:3000"
```

- Free Gemini key → [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
- Free Groq key → [console.groq.com](https://console.groq.com) (no credit card required)

### 3. Set up the database
```bash
npm run db:push
```

### 4. Run
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## How to Play

1. **Create your franchise** — enter a team name, 2–4 char code, pick a colour
2. **Start the auction** — 153 players go one by one, marquee first
3. **Bid** — click "Raise Bid" or press **Spacebar** to outbid AI teams
4. **Watch AI teams compete** — each team consults Gemini using its pre-planned strategy
5. **Timer hits 0** — player sold to highest bidder (or unsold if no bids)
6. **Pause anytime** — the ⏸ button freezes everything including AI bidding
7. **Standings tab** — track all 10 teams' budgets and squads in real time
8. **Auction ends** → view all 10 squads with player photos and prices

---

## Project Structure

```
app/
  page.tsx                    Landing page
  setup/page.tsx              Franchise creation
  game/[sessionId]/
    page.tsx                  Auction room
    squad/page.tsx            Post-auction squad view
  api/
    game/setup/               Create game session + shuffle 153 players
    game/[sessionId]/
      state/                  Full auction state (polled every 4s as fallback)
      bid/                    Place user bid + trigger AI response after 3.5s
      sell/                   Finalise current player on timer expiry
      start/                  Begin auction + fire Squad Architect in background
      pause/ resume/          Freeze/restore timer state in DB
      squad/                  All 10 team squads with player stats
    auctioneer/               Groq endpoint for marquee player intros
    player-image/             ESPN Cricinfo image proxy

components/game/
  AuctionRoom.tsx             Master orchestrator — Socket.IO, state, all hooks
  PlayerShowcase.tsx          Player card — stats, countdown ring, value badge
  TeamPanel.tsx               Right sidebar — franchises, budget bars, overseas count
  BidPanel.tsx                Bid button, budget bar, squad needs meter
  LiveFeed.tsx                Real-time bid history (resets per player)
  StandingsTab.tsx            Live franchise standings tab

lib/
  ipl/data.ts                 153 IPL players + 9 AI team configs with personalities
  ipl/images.ts               Image helpers (proxy, SVG avatar, team logos)
  ai/architect.ts             Agent 1 — Groq squad plan generator
  ai/gemini.ts                Agent 2 — Gemini bid decision with plan context
  ai/bidder.ts                Agent 2 orchestration — bidding loop and delays
  ai/auctioneer.ts            Agent 3 — Groq marquee intro generator
  db/ipl.ts                   All Prisma database operations

hooks/
  useAuctioneer.ts            Agent 3 client — template commentary + speech queue

prisma/
  schema.prisma               Database models (GameSession, GameTeam with squadPlan, etc.)
```

---

## Database Schema

```
GameSession     — auction state, pause state, current bid, timer
GameTeam        — 10 teams per session; squadPlan JSON stores the Architect's plan
IPLPlayer       — 153 players, seeded once and reused across all games
SessionPlayer   — each player's status in this game (PENDING/ACTIVE/SOLD/UNSOLD)
BidHistory      — every bid with team, amount, AI reasoning
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `DIRECT_URL` | ✅ | PostgreSQL direct connection (for migrations) |
| `GEMINI_API_KEY` | ✅ | Google Gemini — bid decisions |
| `GROQ_API_KEY` | ✅ | Groq — squad planning + auctioneer intros (free) |
| `NEXTAUTH_SECRET` | ✅ | Any random string |
| `NEXTAUTH_URL` | ✅ | App URL (`http://localhost:3000` for dev) |
| `LOG_LEVEL` | ❌ | `debug` / `info` / `warn` / `error` (default: `info`) |

---

## npm Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Node.js + Socket.IO + Next.js) |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run db:push` | Sync Prisma schema to database |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |
| `npm run db:generate` | Regenerate Prisma client after schema changes |

---

## License

MIT
