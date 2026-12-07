import express from 'express';
import crypto from 'crypto';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { RoomManager } from './src/server/roomManager.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const roomManager = new RoomManager();

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json());

  // One server-side progressive jackpot shared by every game and every player.
  // It uses virtual game credits only; no payment or cash-out endpoints exist.
  const JACKPOT_SEED = 32500;
  const JACKPOT_CONTRIBUTION = 0.0105;
  const JACKPOT_BASE_CHANCE_AT_50 = 0.0000067; // близько 1 виграшу на 149 254 ставки по 50 ₴
  let jackpotPool = JACKPOT_SEED;
  let jackpotLastWin: Record<string, unknown> | null = null;
  const jackpotRounds = new Map<string, { pool: number; winEvent: Record<string, unknown> | null }>();

  app.get('/api/jackpot/state', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ pool: jackpotPool, lastWin: jackpotLastWin });
  });

  app.post('/api/jackpot/roll', (req, res) => {
    const stake = Number(req.body?.stake);
    const gameId = typeof req.body?.gameId === 'string' ? req.body.gameId.slice(0, 40) : 'game';
    const roundId = typeof req.body?.roundId === 'string' ? req.body.roundId.slice(0, 120) : '';
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId.slice(0, 80) : 'guest';
    if (!Number.isFinite(stake) || stake <= 0 || stake > 1_000_000 || !roundId) {
      res.status(400).json({ error: 'Некоректна ставка або ідентифікатор раунду.' });
      return;
    }

    if (gameId !== 'aztec_gold' && gameId !== 'crazy_monkey') {
      res.status(400).json({ error: 'Джекпот доступний лише в автоматах Піраміди та Мавпи.' });
      return;
    }

    const idempotencyKey = playerId + ':' + roundId;
    const previous = jackpotRounds.get(idempotencyKey);
    if (previous) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ...previous, duplicate: true });
      return;
    }

    jackpotPool = Math.round((jackpotPool + stake * JACKPOT_CONTRIBUTION) * 100) / 100;
    const stakeFactor = Math.max(0.02, Math.min(10, stake / 50));
    const chance = JACKPOT_BASE_CHANCE_AT_50 * stakeFactor;
    const roll = crypto.randomInt(0, 1_000_000_000) / 1_000_000_000;
    let winEvent: Record<string, unknown> | null = null;

    if (roll < chance) {
      const amount = jackpotPool;
      winEvent = {
        id: 'JP-' + crypto.randomUUID(),
        tier: 'grand',
        amount,
        gameId,
        roundId,
        stake,
        newPoolSeed: JACKPOT_SEED,
        timestamp: Date.now(),
      };
      jackpotPool = JACKPOT_SEED;
      jackpotLastWin = winEvent;
    }

    const result = { pool: jackpotPool, winEvent };
    jackpotRounds.set(idempotencyKey, result);
    if (jackpotRounds.size > 5000) {
      const oldestKey = jackpotRounds.keys().next().value;
      if (oldestKey) jackpotRounds.delete(oldestKey);
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'durak-online' });
  });

  app.get('/api/online-stats', (_req, res) => {
    const { onlineCount } = roomManager.getOnlinePresence();
    res.json({ onlineCount });
  });

  wss.on('connection', (ws) => {
    roomManager.registerClient(ws);

    ws.on('message', (data) => {
      roomManager.handleMessage(ws, data.toString());
    });

    ws.on('close', () => {
      roomManager.handleDisconnect(ws);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
