# Real-Time Architecture

The auction runs on **Socket.IO** mounted on a custom Node.js HTTP server (`server.js`). Next.js API routes are served by the same process, so `global.io` is available from any API route.

---

## Socket Events

### Server → Client

| Event | Payload | When |
|-------|---------|------|
| `auction:state` | Full `AuctionState` object | After any state change |
| `auction:bid` | `{ teamId, teamName, teamShort, teamColor, amount, isAI, reasoning }` | Every new bid |
| `ai:thinking` | `{ teamId, teamName, teamShort, teamColor }` | AI team is evaluating |
| `player:sold` | `{ playerName, teamName, teamColor, amount }` | Player sold — triggers voice |
| `player:unsold` | `{ playerName }` | Player unsold — triggers voice |
| `auction:paused` | `{ remainingMs }` | Auction paused |
| `auction:resumed` | Full `AuctionState` | Auction resumed |
| `auction:ended` | Full `AuctionState` | All players done |

### Client → Server

| Event | Payload | When |
|-------|---------|------|
| `join:auction` | `"session:{sessionId}"` | Client enters auction room |
| `leave:auction` | `"session:{sessionId}"` | Client leaves |

---

## Emitting from API Routes

Any API route can emit to a session room:

```typescript
global.io?.to(`session:${sessionId}`).emit('auction:state', state)
global.io?.to(`session:${sessionId}`).emit('player:sold', { playerName, teamName, amount })
```

The `global.io` is typed in `types/global.d.ts`.

---

## Connection Path

Socket.IO mounts at `/api/socketio`. The client connects with:

```typescript
import { io } from 'socket.io-client'
const socket = io({ path: '/api/socketio' })
```

CORS headers for this path are set in `next.config.ts`.

---

## Polling Fallback

`AuctionRoom.tsx` also polls `/api/game/[sessionId]/state` every 4 seconds as a resilience fallback. This ensures the UI stays in sync even if a socket event is missed.

---

## Production Deployment

The server is a standard Node.js process — deploy anywhere that supports persistent Node processes:

- **Railway / Render / Fly.io** — works out of the box
- **Vercel** — not suitable (serverless, no persistent sockets)

Required environment variables on the host: same as local (see `README.md`).

Make sure the host doesn't have a WebSocket idle timeout shorter than the auction timer (15–20 seconds). Railway and Fly.io default to 60 seconds which is fine.

### Health check endpoint

`GET /health` or `GET /api/health` — returns `{ status: "ok", timestamp: "..." }`. Used by Railway / Render for liveness probes.
