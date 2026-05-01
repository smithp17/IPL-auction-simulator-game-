# IPL Auction AI — Bid. Build. Win.

A production-grade, real-time IPL Mega Auction simulation where you own one franchise and compete against **9 AI-powered teams** driven by **Google Gemini**. Every AI team has a distinct personality, bidding strategy, and squad vision — just like the real thing.

---

## Features

### Core Game
- **10 franchises** — you control one, Gemini controls the other nine
- **120+ real IPL players** with authentic career stats (matches, runs, avg, SR, wickets, economy, BBI)
- **₹100 Crore budget** per team — realistic IPL auction economics
- **Hard price ceilings per tier**: Marquee ≤ ₹21Cr · Elite ≤ ₹13Cr · Standard ≤ ₹5.5Cr · Budget ≤ ₹2Cr
- **15-second shot clock** per bid with auto-sell on expiry
- **Pause / Resume** — freeze the auction at any moment; timer state is preserved in the database

### AI Teams (Gemini-powered)
| Team | Strategy | Budget Style |
|------|----------|-------------|
| Mumbai Indians | Balanced analytics, all-rounder focused | Balanced |
| Chennai Super Kings | Experience over youth, spin-friendly | Conservative |
| Royal Challengers Bangalore | Star batsmen at any cost | Aggressive |
| Kolkata Knight Riders | Spin-heavy, data-driven | Balanced |
| Delhi Capitals | Youth brigade, Indian talent | Balanced |
| Rajasthan Royals | Value hunters, analytics-first | Conservative |
| Sunrisers Hyderabad | Explosive openers, pace attack | Aggressive |
| Punjab Kings | Big hitters, match-winners | Aggressive |
| Lucknow Super Giants | Modern, balanced, budget-conscious | Balanced |

Each team calls Gemini before every bid decision — factoring in squad needs, remaining budget, player tier, and their franchise identity.

### Auction Mechanics
- **Optimistic-lock transactions** — concurrent bids are handled at the database level; no two teams can register the same bid amount
- **Real-time Socket.IO** — bids, AI thinking indicators, sold/unsold events all push instantly to every client
- **Marquee-first ordering** — top-tier players open the auction
- **AI thinking delays** — 1–4 second human-like pauses between AI bids
- **Max 2 AI bidding rounds per player** — prevents infinite bidding wars

### Voice Commentary
- **🔊 Live play-by-play** using Web Speech API (built-in, no setup)
- **Optional human-quality voice** via ElevenLabs API (see setup below)
- Announces: player introduction · every bid · sold/unsold · pause/resume
- Mute toggle in the auction header

### UI
- **Live Standings tab** — all 10 franchises ranked by purse, with role breakdown and acquired player grid
- **Player images** — ESPN Cricinfo headshots proxied server-side; professional SVG avatar fallback
- **Team logos** — Wikimedia Commons SVGs for all 9 AI teams; generated badge for your custom team
- **Circular countdown ring** — changes colour as timer runs low
- **Price-to-ceiling bar** — shows how close a bid is to the hard cap

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS, custom CSS design tokens |
| Real-time | Socket.IO (custom Node.js server) |
| Database | PostgreSQL + Prisma ORM |
| AI (bidding) | Google Gemini 1.5 Flash |
| AI (voice) | ElevenLabs TTS (optional) + Web Speech API fallback |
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
# .env
DATABASE_URL="postgresql://postgres:password@localhost:5432/auction_db"
DIRECT_URL="postgresql://postgres:password@localhost:5432/auction_db"
NEXTAUTH_SECRET="any-random-string"
NEXTAUTH_URL="http://localhost:3000"
GEMINI_API_KEY="your_gemini_api_key"

# Optional — human-quality voice commentary
# ELEVENLABS_API_KEY="your_elevenlabs_key"
```

Get a **free Gemini key** → [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)  
Get a **free ElevenLabs key** → [elevenlabs.io](https://elevenlabs.io)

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

1. **Create your franchise** — enter a team name, 2–4 char code, and pick a colour
2. **Start the auction** — 120+ players go one by one, marquee first
3. **Bid** — click "Raise Bid" to outbid AI teams; the amount increments automatically
4. **Watch AI teams compete** — each AI evaluates the player via Gemini and bids if it fits their squad needs and budget
5. **Timer hits 0** — player is automatically sold to the highest bidder (or unsold if no bids)
6. **Pause anytime** — the ⏸ button freezes everything, including AI bidding
7. **Standings tab** — track all 10 teams' budgets and squads in real time
8. **Auction ends** → view all squads with formation layouts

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
    game/setup/               Create game session
    game/[sessionId]/
      state/                  Get full auction state
      bid/                    Place user bid
      sell/                   Finalise current player (auto-sell)
      start/                  Begin auction
      pause/                  Pause auction
      resume/                 Resume auction
      squad/                  All team squads
    player-image/             ESPN Cricinfo image proxy
    tts/                      ElevenLabs TTS proxy

components/game/
  AuctionRoom.tsx             Main auction client (Socket.IO, voice, pause)
  PlayerShowcase.tsx          Current player card with stats
  TeamPanel.tsx               Right sidebar — all franchises
  BidPanel.tsx                User bid controls
  LiveFeed.tsx                Real-time bid history
  StandingsTab.tsx            Live franchise standings

lib/
  ipl/data.ts                 120+ IPL players + 9 AI team configs
  ipl/images.ts               Image URL helpers (proxy, SVG fallback, logos)
  ai/gemini.ts                Gemini prompt engine + price caps
  ai/bidder.ts                AI bidding loop (rounds, delays, locks)
  db/ipl.ts                   All Prisma database operations

hooks/
  useAuctionVoice.ts          Voice commentary (ElevenLabs + Web Speech)

prisma/
  schema.prisma               Database models
```

---

## Database Schema

```
GameSession     — auction state, pause state, bid timer
GameTeam        — 10 teams per session (1 user + 9 AI)
IPLPlayer       — 120+ players, seeded once on first game
SessionPlayer   — player-in-session with status & sold price
BidHistory      — every bid with team, amount, AI reasoning
```

---

## npm Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Node.js + Socket.IO + Next.js) |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run db:push` | Sync Prisma schema to database |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:generate` | Regenerate Prisma client |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection (pooled) |
| `DIRECT_URL` | ✅ | PostgreSQL direct connection (migrations) |
| `GEMINI_API_KEY` | ✅ | Google Gemini API key (free tier works) |
| `NEXTAUTH_SECRET` | ✅ | Any random string (legacy, kept for auth middleware) |
| `NEXTAUTH_URL` | ✅ | App URL (`http://localhost:3000` for dev) |
| `ELEVENLABS_API_KEY` | ❌ | Optional — enables human-quality voice commentary |
| `LOG_LEVEL` | ❌ | `debug` / `info` / `warn` / `error` (default: `info`) |

---

## License

MIT
