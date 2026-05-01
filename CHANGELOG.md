# Changelog

## [2.0.0] — 2026-04-30 · IPL Auction AI Edition

Complete ground-up rebuild. The original multi-user product auction platform was replaced with an AI-driven IPL franchise auction game.

### Added
- **Google Gemini AI** — 9 AI franchises each call `gemini-1.5-flash` before every bid decision
- **120+ real IPL players** with authentic career stats sourced from ESPN Cricinfo
- **Hard price ceilings per tier**: Marquee ≤ ₹21Cr · Elite ≤ ₹13Cr · Standard ≤ ₹5.5Cr · Budget ≤ ₹2Cr
- **Realistic bidding engine** — max 2 AI rounds per player, 3-team cap per round, budget reserve enforced
- **Pause / Resume** — freezes timer state in database (`isPaused`, `pausedRemainingMs`); AI bidding respects pause
- **Voice commentary** via Web Speech API with optional ElevenLabs human-quality voice upgrade
- **Live Standings tab** — all 10 franchises ranked by purse with role breakdown and player photo grid
- **Player image proxy** at `/api/player-image` — fetches ESPN Cricinfo headshots server-side with correct Referer header
- **Inline SVG avatars** — professional role-coloured fallback for players without headshots
- **Generated team badge logos** — SVG badge for user's custom franchise; Wikimedia logos for AI teams
- **Concurrent bid protection** — `placeBid` uses Serializable transaction + optimistic lock (`WHERE currentBid = $readValue`)
- **Dedicated socket events** — `player:sold`, `player:unsold`, `auction:paused`, `auction:resumed` for precise voice triggers
- **No authentication required** — sessions stored in `localStorage`; removed NextAuth entirely
- `app/api/tts/route.ts` — ElevenLabs proxy with `eleven_turbo_v2_5` model
- `hooks/useAuctionVoice.ts` — queued announcement system, probes ElevenLabs on mount, falls back gracefully

### Changed
- Prisma schema stripped to 5 models: `GameSession`, `GameTeam`, `IPLPlayer`, `SessionPlayer`, `BidHistory`
- `GameSession` gained `isPaused`, `pausedRemainingMs`
- All old auction API routes removed (`/api/auctions`, `/api/bids`, `/api/teams`, `/api/players`, etc.)
- `app/layout.tsx` — removed Header, SessionProvider, ToastProvider, NextAuth session; pure server component
- Tailwind design system replaced with CSS custom properties (`--bg`, `--gold`, `--border`, etc.)

### Removed
- NextAuth / login / register / user accounts
- Old `Auction`, `Bid`, `Team`, `Player`, `User` Prisma models
- All old UI components (`components/auction/*`, `components/layout/Header`, `components/ui/*`)
- All old library files (`lib/auth`, `lib/auction/*`, `lib/monitoring/*`, `lib/socket/*`)
- All old pages (`/admin`, `/login`, `/register`, `/profile`, `/auction/*`)

---

## [1.x] — Original AuctionMaker

Multi-user real-time bidding platform supporting product auctions and IPL-style team auctions. Features included NextAuth authentication, wallet budgets, RTM (Right to Match), admin dashboards, and analytics.
