# Database Setup

PostgreSQL 14+ required.

## Local Setup

### 1. Create the database
```bash
psql -U postgres -c "CREATE DATABASE auction_db;"
```

### 2. Configure `.env`
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/auction_db"
DIRECT_URL="postgresql://postgres:yourpassword@localhost:5432/auction_db"
```

### 3. Push the schema
```bash
npm run db:push
```

IPL players are seeded automatically on the first game session — no manual seeding needed.

---

## Schema Overview

### `game_sessions`
One row per auction game. Tracks current player, bid, timer, and pause state.

| Column | Type | Notes |
|--------|------|-------|
| `status` | enum | `SETUP` → `AUCTION` → `ENDED` |
| `isPaused` | bool | Whether auction is currently frozen |
| `pausedRemainingMs` | int? | Milliseconds remaining at pause time |
| `currentBid` | float | Current highest bid in Crore |
| `bidEndsAt` | datetime? | When the 15-second shot clock expires |

### `game_teams`
Ten teams per session — 1 user + 9 AI.

| Column | Type | Notes |
|--------|------|-------|
| `isUserTeam` | bool | True for the human player |
| `personality` | string? | Gemini prompt for AI teams |
| `budget` | float | Starting budget (100 Crore) |
| `spent` | float | Running spend total |

### `ipl_players`
Seeded from `lib/ipl/data.ts`. 120+ real players with full IPL career stats.

| Column | Type | Notes |
|--------|------|-------|
| `slug` | string | URL-safe unique key |
| `tier` | int | 1=Marquee · 2=Elite · 3=Standard · 4=Budget |
| `basePrice` | float | Opening bid in Crore |
| `recentForm` | float | Form rating 1–10 |

### `session_players`
Each player's status and outcome within a session.

| Column | Type | Notes |
|--------|------|-------|
| `status` | enum | `PENDING` → `ACTIVE` → `SOLD` / `UNSOLD` |
| `soldPrice` | float? | Final sale price |
| `orderIndex` | int | Auction order (by tier, shuffled within) |

### `bid_history`
Every bid placed, with AI reasoning.

| Column | Type | Notes |
|--------|------|-------|
| `isAI` | bool | AI or human bid |
| `aiReasoning` | string? | Gemini one-line explanation |

---

## Useful Commands

```bash
# Reset all data (drops + recreates schema)
psql -U postgres -c "DROP DATABASE auction_db; CREATE DATABASE auction_db;"
npm run db:push

# Visual inspector
npm run db:studio   # → http://localhost:5555

# Regenerate Prisma client after schema changes
npm run db:generate
```

---

## Concurrency

`placeBid` uses a **Serializable transaction with an optimistic lock**. If two bids arrive at the same millisecond, only the first write succeeds:

```
UPDATE game_sessions
SET current_bid = $new, bid_ends_at = now() + 15s
WHERE id = $session AND current_bid = $old   ← only matches if nobody else bid
```

The second concurrent write finds `current_bid` already changed, returns `count = 0`, and is rejected silently.
