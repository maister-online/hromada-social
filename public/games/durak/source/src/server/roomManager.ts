import crypto from 'crypto';
import type { WebSocket } from 'ws';
import {
  applyGameAction,
  createInitialGameState,
  projectGameView,
} from '../shared/durakEngine.ts';
import { formatChips, validateStake } from '../shared/stakes.ts';
import type {
  ChatMessage,
  ClientWsMessage,
  DurakGameState,
  GameVariant,
  OnlinePlayerSummary,
  RoomSeatInfo,
  RoomSummary,
  ServerWsMessage,
  StakeCategory,
} from '../shared/types.ts';

const INITIAL_PLAYER_BALANCE = 10_000;

interface InternalSeat extends RoomSeatInfo {
  sessionToken: string;
  ws: WebSocket | null;
  cleanupTimer?: ReturnType<typeof setTimeout>;
}

interface InternalRoom {
  roomId: string;
  roomNumber: number;
  title: string;
  variant: GameVariant;
  stakeCategory: StakeCategory;
  stakeAmount: number;
  potSettled: boolean;
  maxPlayers: 2 | 3 | 4 | 5;
  isPrivate: boolean;
  passwordHash: string | null;
  passwordSalt: string | null;
  ownerId: string;
  status: 'waiting' | 'playing' | 'finished';
  seats: InternalSeat[];
  chat: ChatMessage[];
  gameState: DurakGameState | null;
  createdAt: number;
}

interface ClientSession {
  ws: WebSocket;
  playerId: string | null;
  name: string;
  avatarId: string;
  roomId: string | null;
  lastLobbyChatAt: number;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private clients = new Map<WebSocket, ClientSession>();
  private playerBalances = new Map<string, number>();
  private lobbyChat: ChatMessage[] = [];
  private nextRoomNumber = 101;

  private getBalance(playerId: string): number {
    const existing = this.playerBalances.get(playerId);
    if (typeof existing === 'number') return existing;
    this.playerBalances.set(playerId, INITIAL_PLAYER_BALANCE);
    return INITIAL_PLAYER_BALANCE;
  }

  private sendBalanceUpdate(playerId: string): void {
    const balance = this.getBalance(playerId);
    for (const client of this.clients.values()) {
      if (client.playerId === playerId) {
        this.send(client.ws, { type: 'BALANCE_UPDATED', balance });
      }
    }
  }

  private refundSeatBet(room: InternalRoom, seat: InternalSeat): number {
    if (seat.betPlaced && seat.betAmount > 0 && !room.potSettled) {
      const refunded = seat.betAmount;
      this.playerBalances.set(seat.playerId, this.getBalance(seat.playerId) + refunded);
      seat.betPlaced = false;
      seat.betAmount = 0;
      this.sendBalanceUpdate(seat.playerId);
      return refunded;
    }
    seat.betPlaced = false;
    seat.betAmount = 0;
    return 0;
  }

  registerClient(ws: WebSocket): void {
    this.clients.set(ws, {
      ws,
      playerId: null,
      name: 'Гравець',
      avatarId: 'maksym',
      roomId: null,
      lastLobbyChatAt: 0,
    });
  }

  private send(ws: WebSocket | null, payload: ServerWsMessage): void {
    if (!ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify(payload));
  }

  private toRoomSummary(room: InternalRoom): RoomSummary {
    const potAmount = room.seats.reduce(
      (sum, s) => sum + (s.betPlaced ? s.betAmount : 0),
      0
    );
    return {
      roomId: room.roomId,
      roomNumber: room.roomNumber,
      title: room.title,
      variant: room.variant,
      stakeCategory: room.stakeCategory,
      stakeAmount: room.stakeAmount,
      potAmount,
      maxPlayers: room.maxPlayers,
      isPrivate: room.isPrivate,
      ownerId: room.ownerId,
      status: room.status,
      seats: room.seats.map((s) => ({
        playerId: s.playerId,
        name: s.name,
        avatarId: s.avatarId,
        ready: s.ready,
        betPlaced: s.betPlaced,
        betAmount: s.betAmount,
        connected: s.connected,
        disconnectedAt: s.disconnectedAt,
      })),
      createdAt: room.createdAt,
    };
  }

  private listRoomSummaries(): RoomSummary[] {
    return Array.from(this.rooms.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => this.toRoomSummary(r));
  }

  getOnlinePresence(): { onlineCount: number; players: OnlinePlayerSummary[] } {
    const uniquePlayers = new Map<string, OnlinePlayerSummary>();
    for (const client of this.clients.values()) {
      if (!client.playerId || client.ws.readyState !== 1) continue;
      const room = client.roomId ? this.rooms.get(client.roomId) : undefined;
      const status: OnlinePlayerSummary['status'] = room
        ? room.status === 'playing'
          ? 'playing'
          : 'waiting'
        : 'lobby';
      uniquePlayers.set(client.playerId, {
        playerId: client.playerId,
        name: client.name,
        avatarId: client.avatarId,
        status,
        roomNumber: room?.roomNumber,
      });
    }
    const players = Array.from(uniquePlayers.values());
    return {
      onlineCount: players.length,
      players,
    };
  }

  private broadcastPresence(): void {
    const presence = this.getOnlinePresence();
    const payload: ServerWsMessage = {
      type: 'ONLINE_PRESENCE',
      onlineCount: presence.onlineCount,
      players: presence.players,
    };
    for (const client of this.clients.values()) {
      this.send(client.ws, payload);
    }
  }

  private broadcastLobby(): void {
    const payload: ServerWsMessage = {
      type: 'ROOMS_LIST',
      rooms: this.listRoomSummaries(),
    };
    for (const client of this.clients.values()) {
      if (!client.roomId) {
        this.send(client.ws, payload);
      }
    }
  }

  private broadcastRoomUpdated(room: InternalRoom): void {
    const payload: ServerWsMessage = {
      type: 'ROOM_UPDATED',
      room: this.toRoomSummary(room),
    };
    for (const seat of room.seats) {
      this.send(seat.ws, payload);
    }
    this.broadcastLobby();
    this.broadcastPresence();
  }

  private broadcastGameState(room: InternalRoom): void {
    if (!room.gameState) return;
    for (const seat of room.seats) {
      if (seat.ws) {
        this.send(seat.ws, {
          type: 'GAME_STATE',
          gameView: projectGameView(room.gameState, seat.playerId),
        });
      }
    }
  }

  private addSystemChat(room: InternalRoom, text: string): void {
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      senderId: 'system',
      senderName: 'Стіл',
      text,
      timestamp: Date.now(),
      system: true,
    };
    room.chat = [...room.chat.slice(-79), msg];
    for (const seat of room.seats) {
      this.send(seat.ws, { type: 'CHAT_MESSAGE', message: msg });
    }
  }

  private removeSeatFromRoom(room: InternalRoom, playerId: string, reasonText?: string): void {
    const idx = room.seats.findIndex((s) => s.playerId === playerId);
    if (idx === -1) return;
    const removed = room.seats[idx];
    if (removed.cleanupTimer) {
      clearTimeout(removed.cleanupTimer);
    }
    const refunded = this.refundSeatBet(room, removed);
    room.seats.splice(idx, 1);

    if (room.seats.length === 0) {
      this.rooms.delete(room.roomId);
      this.broadcastLobby();
      return;
    }

    if (room.ownerId === playerId) {
      room.ownerId = room.seats[0].playerId;
      room.seats[0].ready = true;
    }

    if (reasonText) {
      const suffix =
        refunded > 0 ? ` Ставку ${formatChips(refunded)} фішок повернуто.` : '';
      this.addSystemChat(room, `${reasonText}${suffix}`);
    }
    this.broadcastRoomUpdated(room);
  }

  handleMessage(ws: WebSocket, rawData: string): void {
    const session = this.clients.get(ws);
    if (!session) return;

    let msg: ClientWsMessage;
    try {
      msg = JSON.parse(rawData) as ClientWsMessage;
    } catch {
      this.send(ws, { type: 'ERROR', code: 'BAD_JSON', message: 'Некоректний формат повідомлення.' });
      return;
    }

    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
      return;
    }

    switch (msg.type) {
      case 'PING': {
        this.send(ws, { type: 'PONG' });
        return;
      }

      case 'HELLO': {
        const playerId = sanitizeText(msg.playerId, 64);
        if (!playerId) return;
        session.playerId = playerId;
        session.name = sanitizeText(msg.name, 24) || 'Гравець';
        session.avatarId = sanitizeText(msg.avatarId, 2048) || 'maksym';
        const hostBalance = Number(msg.initialBalance);
        if (Number.isFinite(hostBalance)) {
          this.playerBalances.set(playerId, Math.max(0, Math.min(1_000_000_000, Math.floor(hostBalance))));
        } else if (!this.playerBalances.has(playerId)) {
          this.playerBalances.set(playerId, INITIAL_PLAYER_BALANCE);
        }
        const balance = this.getBalance(playerId);
        this.send(ws, { type: 'WELCOME', playerId, balance });
        this.send(ws, { type: 'ROOMS_LIST', rooms: this.listRoomSummaries() });
        this.send(ws, { type: 'LOBBY_CHAT_HISTORY', messages: this.lobbyChat });
        this.broadcastPresence();
        return;
      }

      case 'SYNC_BALANCE': {
        if (!session.playerId) return;
        const hostBalance = Number(msg.balance);
        if (!Number.isFinite(hostBalance)) return;
        const updated = Math.max(0, Math.min(1_000_000_000, Math.floor(hostBalance)));
        this.playerBalances.set(session.playerId, updated);
        this.sendBalanceUpdate(session.playerId);
        return;
      }

      case 'CLAIM_BONUS': {
        if (!session.playerId) return;
        const current = this.getBalance(session.playerId);
        if (current >= 1000) {
          this.send(ws, {
            type: 'ERROR',
            code: 'BONUS_NOT_NEEDED',
            message: 'Поповнення доступне, коли баланс менший за 1 000 фішок.',
          });
          return;
        }
        const updated = current + 2000;
        this.playerBalances.set(session.playerId, updated);
        this.send(ws, { type: 'BALANCE_UPDATED', balance: updated });
        return;
      }

      case 'UPDATE_PROFILE': {
        if (!session.playerId) return;
        const name = sanitizeText(msg.name, 24) || session.name;
        const avatarId = sanitizeText(msg.avatarId, 2048) || session.avatarId;
        session.name = name;
        session.avatarId = avatarId;

        if (session.roomId) {
          const room = this.rooms.get(session.roomId);
          if (room && room.status === 'waiting') {
            const seat = room.seats.find((s) => s.playerId === session.playerId);
            if (seat) {
              seat.name = name;
              seat.avatarId = avatarId;
              this.broadcastRoomUpdated(room);
              return;
            }
          }
        }
        this.broadcastPresence();
        return;
      }

      case 'LIST_ROOMS': {
        this.send(ws, { type: 'ROOMS_LIST', rooms: this.listRoomSummaries() });
        const presence = this.getOnlinePresence();
        this.send(ws, {
          type: 'ONLINE_PRESENCE',
          onlineCount: presence.onlineCount,
          players: presence.players,
        });
        return;
      }

      case 'CREATE_ROOM': {
        const playerId = sanitizeText(msg.playerId, 64);
        const name = sanitizeText(msg.name, 24) || 'Гравець';
        const avatarId = sanitizeText(msg.avatarId, 2048) || 'maksym';
        const maxPlayers = msg.maxPlayers;

        if (!playerId) {
          this.send(ws, { type: 'ERROR', code: 'INVALID_PLAYER', message: 'Невірний профіль гравця.' });
          return;
        }
        if (![2, 3, 4, 5].includes(maxPlayers)) {
          this.send(ws, { type: 'ERROR', code: 'INVALID_CAPACITY', message: 'Кількість гравців має бути від 2 до 5.' });
          return;
        }

        const isPrivate = Boolean(msg.isPrivate);
        const rawPassword = typeof msg.password === 'string' ? msg.password.trim() : '';
        if (isPrivate && rawPassword.length < 2) {
          this.send(ws, {
            type: 'ERROR',
            code: 'WEAK_PASSWORD',
            message: 'Для приватного столу вкажіть пароль (мінімум 2 символи).',
          });
          return;
        }

        const stakeCheck = validateStake(
          msg.stakeCategory ?? '0-100',
          msg.stakeAmount ?? 0
        );
        if (!stakeCheck.ok) {
          this.send(ws, {
            type: 'ERROR',
            code: 'INVALID_STAKE',
            message: stakeCheck.error,
          });
          return;
        }

        const ownerBalance = this.getBalance(playerId);
        if (ownerBalance < stakeCheck.amount) {
          this.send(ws, {
            type: 'ERROR',
            code: 'INSUFFICIENT_CHIPS',
            message: `Недостатньо фішок для створення столу зі ставкою ${formatChips(stakeCheck.amount)} (у вас ${formatChips(ownerBalance)}).`,
          });
          return;
        }

        if (session.roomId) {
          const prev = this.rooms.get(session.roomId);
          if (prev) this.removeSeatFromRoom(prev, playerId);
          session.roomId = null;
        }

        const roomNumber = this.nextRoomNumber++;
        const roomId = crypto.randomUUID();
        const title = sanitizeText(msg.title, 36) || `Стіл #${roomNumber}`;
        const variant: GameVariant = msg.variant === 'perevodnoy' ? 'perevodnoy' : 'podkidnoy';
        const salt = isPrivate ? crypto.randomBytes(16).toString('hex') : null;
        const hash = isPrivate && salt ? hashPassword(rawPassword, salt) : null;
        const sessionToken = crypto.randomBytes(24).toString('hex');

        const room: InternalRoom = {
          roomId,
          roomNumber,
          title,
          variant,
          stakeCategory: stakeCheck.category,
          stakeAmount: stakeCheck.amount,
          potSettled: false,
          maxPlayers,
          isPrivate,
          passwordHash: hash,
          passwordSalt: salt,
          ownerId: playerId,
          status: 'waiting',
          seats: [
            {
              playerId,
              name,
              avatarId,
              ready: true,
              betPlaced: false,
              betAmount: 0,
              connected: true,
              disconnectedAt: null,
              sessionToken,
              ws,
            },
          ],
          chat: [
            {
              id: crypto.randomUUID(),
              senderId: 'system',
              senderName: 'Стіл',
              text: `${name} створив(ла) стіл #${roomNumber} (${variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'}, ставка ${formatChips(stakeCheck.amount)} фішок, ${maxPlayers} гравці).`,
              timestamp: Date.now(),
              system: true,
            },
          ],
          gameState: null,
          createdAt: Date.now(),
        };

        this.rooms.set(roomId, room);
        session.playerId = playerId;
        session.name = name;
        session.avatarId = avatarId;
        session.roomId = roomId;

        this.send(ws, {
          type: 'ROOM_JOINED',
          room: this.toRoomSummary(room),
          sessionToken,
          chat: room.chat,
          gameView: null,
          balance: this.getBalance(playerId),
        });
        this.broadcastLobby();
        this.broadcastPresence();
        return;
      }

      case 'JOIN_ROOM': {
        const playerId = sanitizeText(msg.playerId, 64);
        const name = sanitizeText(msg.name, 24) || 'Гравець';
        const avatarId = sanitizeText(msg.avatarId, 2048) || 'olena';
        const room = this.rooms.get(msg.roomId);

        if (!room) {
          this.send(ws, { type: 'ERROR', code: 'ROOM_NOT_FOUND', message: 'Стіл не знайдено або його вже закрито.' });
          return;
        }

        // Check if this player is already seated (rejoin)
        const existingSeat = room.seats.find((s) => s.playerId === playerId);
        if (existingSeat) {
          if (existingSeat.cleanupTimer) {
            clearTimeout(existingSeat.cleanupTimer);
            existingSeat.cleanupTimer = undefined;
          }
          existingSeat.ws = ws;
          existingSeat.connected = true;
          existingSeat.disconnectedAt = null;
          existingSeat.name = name;
          existingSeat.avatarId = avatarId;
          session.playerId = playerId;
          session.roomId = room.roomId;

          if (room.gameState) {
            const gp = room.gameState.players.find((p) => p.id === playerId);
            if (gp) gp.isConnected = true;
          }

          this.send(ws, {
            type: 'ROOM_JOINED',
            room: this.toRoomSummary(room),
            sessionToken: existingSeat.sessionToken,
            chat: room.chat,
            gameView: room.gameState ? projectGameView(room.gameState, playerId) : null,
            balance: this.getBalance(playerId),
          });
          this.broadcastRoomUpdated(room);
          this.broadcastGameState(room);
          return;
        }

        if (room.status !== 'waiting') {
          this.send(ws, { type: 'ERROR', code: 'GAME_IN_PROGRESS', message: 'За цим столом уже триває партія.' });
          return;
        }
        if (room.seats.length >= room.maxPlayers) {
          this.send(ws, { type: 'ERROR', code: 'ROOM_FULL', message: 'Усі місця за цим столом уже зайняті.' });
          return;
        }
        if (room.isPrivate && room.passwordHash && room.passwordSalt) {
          const password = typeof msg.password === 'string' ? msg.password.trim() : '';
          if (!password || !verifyPassword(password, room.passwordSalt, room.passwordHash)) {
            this.send(ws, { type: 'ERROR', code: 'WRONG_PASSWORD', message: 'Невірний пароль для входу до столу.' });
            return;
          }
        }

        if (session.roomId && session.roomId !== room.roomId) {
          const prev = this.rooms.get(session.roomId);
          if (prev) this.removeSeatFromRoom(prev, playerId);
        }

        const sessionToken = crypto.randomBytes(24).toString('hex');
        room.seats.push({
          playerId,
          name,
          avatarId,
          ready: false,
          betPlaced: false,
          betAmount: 0,
          connected: true,
          disconnectedAt: null,
          sessionToken,
          ws,
        });

        session.playerId = playerId;
        session.name = name;
        session.avatarId = avatarId;
        session.roomId = room.roomId;

        this.send(ws, {
          type: 'ROOM_JOINED',
          room: this.toRoomSummary(room),
          sessionToken,
          chat: room.chat,
          gameView: null,
          balance: this.getBalance(playerId),
        });
        this.addSystemChat(room, `${name} приєднався(лась) до столу.`);
        this.broadcastRoomUpdated(room);
        return;
      }

      case 'RECONNECT_ROOM': {
        const room = this.rooms.get(msg.roomId);
        if (!room) {
          this.send(ws, { type: 'ERROR', code: 'ROOM_EXPIRED', message: 'Ігровий стіл більше не існує.' });
          return;
        }
        const seat = room.seats.find((s) => s.playerId === msg.playerId);
        if (!seat || !safeTokenEquals(seat.sessionToken, msg.sessionToken)) {
          this.send(ws, { type: 'ERROR', code: 'RECONNECT_DENIED', message: 'Не вдалося відновити сесію за столом.' });
          return;
        }
        if (seat.cleanupTimer) {
          clearTimeout(seat.cleanupTimer);
          seat.cleanupTimer = undefined;
        }
        seat.ws = ws;
        seat.connected = true;
        seat.disconnectedAt = null;
        session.playerId = seat.playerId;
        session.name = seat.name;
        session.avatarId = seat.avatarId;
        session.roomId = room.roomId;

        if (room.gameState) {
          const gp = room.gameState.players.find((p) => p.id === seat.playerId);
          if (gp) gp.isConnected = true;
        }

        this.send(ws, {
          type: 'ROOM_JOINED',
          room: this.toRoomSummary(room),
          sessionToken: seat.sessionToken,
          chat: room.chat,
          gameView: room.gameState ? projectGameView(room.gameState, seat.playerId) : null,
          balance: this.getBalance(seat.playerId),
        });
        this.addSystemChat(room, `${seat.name} повернувся(лась) за стіл.`);
        this.broadcastRoomUpdated(room);
        this.broadcastGameState(room);
        return;
      }

      case 'LEAVE_ROOM': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room) {
          session.roomId = null;
          this.send(ws, { type: 'ROOM_LEFT' });
          return;
        }
        const seat = room.seats.find((s) => s.playerId === session.playerId);
        const leavingName = seat?.name ?? 'Гравець';

        if (room.status === 'playing' && room.gameState && room.gameState.boutPhase !== 'GAME_OVER') {
          // During an active game, mark player disconnected/left so remaining players are notified
          if (seat) {
            seat.connected = false;
            seat.ws = null;
            seat.disconnectedAt = Date.now();
            const gp = room.gameState.players.find((p) => p.id === session.playerId);
            if (gp) gp.isConnected = false;
            session.roomId = null;
            this.send(ws, { type: 'ROOM_LEFT' });
            this.addSystemChat(room, `${leavingName} вийшов(ла) зі столу (може повернутися).`);
            this.broadcastRoomUpdated(room);
            this.broadcastGameState(room);

            // If nobody is connected anymore, close room after 2 minutes & refund unsettled bets
            if (room.seats.every((s) => !s.connected)) {
              seat.cleanupTimer = setTimeout(() => {
                if (room.seats.every((s) => !s.connected)) {
                  for (const s of room.seats) {
                    this.refundSeatBet(room, s);
                  }
                  this.rooms.delete(room.roomId);
                  this.broadcastLobby();
                }
              }, 120_000);
            }
          }
          return;
        }

        session.roomId = null;
        this.send(ws, { type: 'ROOM_LEFT' });
        this.removeSeatFromRoom(room, session.playerId, `${leavingName} залишив(ла) стіл.`);
        this.broadcastPresence();
        return;
      }

      case 'DELETE_ROOM': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room) {
          session.roomId = null;
          this.send(ws, { type: 'ROOM_LEFT' });
          this.broadcastLobby();
          return;
        }
        if (room.ownerId !== session.playerId) {
          this.send(ws, {
            type: 'ERROR',
            code: 'NOT_OWNER',
            message: 'Тільки власник може видалити стіл.',
          });
          return;
        }

        for (const s of room.seats) {
          if (s.cleanupTimer) {
            clearTimeout(s.cleanupTimer);
            s.cleanupTimer = undefined;
          }
          this.refundSeatBet(room, s);
        }

        for (const client of this.clients.values()) {
          if (client.roomId === room.roomId) {
            client.roomId = null;
          }
        }

        this.rooms.delete(room.roomId);

        for (const s of room.seats) {
          if (s.playerId === session.playerId) {
            this.send(s.ws, { type: 'ROOM_LEFT' });
          } else {
            this.send(s.ws, {
              type: 'ROOM_DELETED',
              roomId: room.roomId,
              message: `Власник видалив стіл #${room.roomNumber}. Поставлені ставки повернено.`,
            });
          }
        }

        this.broadcastLobby();
        this.broadcastPresence();
        return;
      }

      case 'PLACE_BET': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room || room.status !== 'waiting') return;
        const seat = room.seats.find((s) => s.playerId === session.playerId);
        if (!seat || seat.betPlaced) return;

        const bal = this.getBalance(seat.playerId);
        if (bal < room.stakeAmount) {
          this.send(ws, {
            type: 'ERROR',
            code: 'INSUFFICIENT_CHIPS',
            message: `Недостатньо фішок для ставки (потрібно ${formatChips(room.stakeAmount)}, у вас ${formatChips(bal)}).`,
          });
          return;
        }

        if (room.stakeAmount > 0) {
          this.playerBalances.set(seat.playerId, bal - room.stakeAmount);
        }
        seat.betPlaced = true;
        seat.betAmount = room.stakeAmount;
        seat.ready = true;
        this.sendBalanceUpdate(seat.playerId);
        this.addSystemChat(
          room,
          room.stakeAmount > 0
            ? `${seat.name} поставив(ла) ставку ${formatChips(room.stakeAmount)} фішок.`
            : `${seat.name} підтвердив(ла) участь (ставка 0).`
        );
        this.broadcastRoomUpdated(room);
        return;
      }

      case 'CANCEL_BET': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room || room.status !== 'waiting') return;
        const seat = room.seats.find((s) => s.playerId === session.playerId);
        if (!seat || !seat.betPlaced) return;

        const refunded = this.refundSeatBet(room, seat);
        seat.ready = seat.playerId === room.ownerId;
        this.addSystemChat(
          room,
          refunded > 0
            ? `${seat.name} скасував(ла) ставку (${formatChips(refunded)} фішок повернуто).`
            : `${seat.name} скасував(ла) підтвердження ставки.`
        );
        this.broadcastRoomUpdated(room);
        return;
      }

      case 'TOGGLE_READY': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room || room.status !== 'waiting') return;
        const seat = room.seats.find((s) => s.playerId === session.playerId);
        if (!seat) return;
        if (seat.playerId === room.ownerId) {
          seat.ready = true;
        } else {
          seat.ready = !seat.ready;
        }
        this.broadcastRoomUpdated(room);
        return;
      }

      case 'START_GAME': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room) return;
        if (room.ownerId !== session.playerId) {
          this.send(ws, { type: 'ERROR', code: 'NOT_OWNER', message: 'Тільки власник столу може запустити гру.' });
          return;
        }
        if (room.seats.length < room.maxPlayers) {
          this.send(ws, {
            type: 'ERROR',
            code: 'NOT_ENOUGH_PLAYERS',
            message: `Потрібно зібрати всіх ${room.maxPlayers} гравців перед початком.`,
          });
          return;
        }
        if (room.seats.some((s) => !s.connected)) {
          this.send(ws, {
            type: 'ERROR',
            code: 'PLAYER_DISCONNECTED',
            message: 'Дочекайтесь підключення всіх гравців за столом.',
          });
          return;
        }
        if (room.seats.some((s) => !s.betPlaced || s.betAmount !== room.stakeAmount)) {
          this.send(ws, {
            type: 'ERROR',
            code: 'BETS_PENDING',
            message: 'Гра починається лише тоді, коли всі гравці поставили ставку.',
          });
          return;
        }

        room.status = 'playing';
        room.potSettled = false;
        room.gameState = createInitialGameState(
          room.seats.map((s) => ({
            id: s.playerId,
            name: s.name,
            avatarId: s.avatarId,
            isBot: false,
          })),
          room.variant,
          { stakeCategory: room.stakeCategory, stakeAmount: room.stakeAmount }
        );

        this.addSystemChat(
          room,
          `Партію розпочато (${room.variant === 'perevodnoy' ? 'Перевідний' : 'Підкидний'}, банк ${formatChips(room.stakeAmount * room.seats.length)} фішок)! Успіхів за столом.`
        );
        this.broadcastRoomUpdated(room);
        this.broadcastGameState(room);
        return;
      }

      case 'RESTART_GAME': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room) return;
        if (room.ownerId !== session.playerId) {
          this.send(ws, { type: 'ERROR', code: 'NOT_OWNER', message: 'Тільки власник може почати нову партію.' });
          return;
        }
        if (room.seats.some((s) => !s.connected)) {
          this.send(ws, {
            type: 'ERROR',
            code: 'PLAYER_DISCONNECTED',
            message: 'Дочекайтесь повернення всіх гравців або створіть новий стіл.',
          });
          return;
        }

        // For staked tables, return everyone to the waiting room so each player confirms/places their next bet
        if (room.stakeAmount > 0) {
          room.status = 'waiting';
          room.gameState = null;
          room.potSettled = false;
          for (const s of room.seats) {
            s.betPlaced = false;
            s.betAmount = 0;
            s.ready = s.playerId === room.ownerId;
          }
          this.addSystemChat(room, 'Новий раунд! Поставте ставку, щоб почати наступну партію.');
          const summary = this.toRoomSummary(room);
          for (const s of room.seats) {
            this.send(s.ws, {
              type: 'ROOM_JOINED',
              room: summary,
              sessionToken: s.sessionToken,
              chat: room.chat,
              gameView: null,
              balance: this.getBalance(s.playerId),
            });
          }
          this.broadcastLobby();
          this.broadcastPresence();
          return;
        }

        room.status = 'playing';
        room.potSettled = false;
        room.gameState = createInitialGameState(
          room.seats.map((s) => ({
            id: s.playerId,
            name: s.name,
            avatarId: s.avatarId,
            isBot: false,
          })),
          room.variant,
          { stakeCategory: room.stakeCategory, stakeAmount: room.stakeAmount }
        );
        this.addSystemChat(room, 'Почалася нова партія!');
        this.broadcastRoomUpdated(room);
        this.broadcastGameState(room);
        return;
      }

      case 'GAME_ACTION': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room || !room.gameState) {
          this.send(ws, { type: 'ERROR', code: 'NO_ACTIVE_GAME', message: 'Активну партію не знайдено.' });
          return;
        }

        const result = applyGameAction(room.gameState, session.playerId, msg.action);
        if (!result.ok) {
          this.send(ws, { type: 'ERROR', code: 'ILLEGAL_MOVE', message: result.error });
          return;
        }

        room.gameState = result.state;
        if (room.gameState.boutPhase === 'GAME_OVER') {
          room.status = 'finished';
          if (!room.potSettled && room.gameState.payouts) {
            room.potSettled = true;
            for (const [pid, payout] of Object.entries(room.gameState.payouts)) {
              if (payout > 0) {
                this.playerBalances.set(pid, this.getBalance(pid) + payout);
                this.sendBalanceUpdate(pid);
              }
            }
            for (const s of room.seats) {
              s.betPlaced = false;
              s.betAmount = 0;
            }
            if (room.gameState.potAmount > 0) {
              this.addSystemChat(
                room,
                `Банк ${formatChips(room.gameState.potAmount)} фішок розіграно!`
              );
            }
          }
          this.broadcastRoomUpdated(room);
        }
        this.broadcastGameState(room);
        return;
      }

      case 'SEND_CHAT': {
        if (!session.playerId) return;
        const room = this.rooms.get(msg.roomId);
        if (!room) return;
        const seat = room.seats.find((s) => s.playerId === session.playerId);
        if (!seat) return;
        const text = sanitizeText(msg.text, 240);
        if (!text) return;

        const chatMsg: ChatMessage = {
          id: crypto.randomUUID(),
          senderId: seat.playerId,
          senderName: seat.name,
          senderAvatarId: seat.avatarId,
          text,
          timestamp: Date.now(),
        };
        room.chat = [...room.chat.slice(-79), chatMsg];
        for (const s of room.seats) {
          this.send(s.ws, { type: 'CHAT_MESSAGE', message: chatMsg });
        }
        return;
      }

      case 'SEND_LOBBY_CHAT': {
        if (!session.playerId) return;
        const now = Date.now();
        if (now - session.lastLobbyChatAt < 400) {
          this.send(ws, {
            type: 'ERROR',
            code: 'CHAT_RATE_LIMIT',
            message: 'Зачекайте мить перед наступним повідомленням.',
          });
          return;
        }
        const text = sanitizeText(msg.text, 240);
        if (!text) return;
        session.lastLobbyChatAt = now;

        const chatMsg: ChatMessage = {
          id: crypto.randomUUID(),
          senderId: session.playerId,
          senderName: session.name,
          senderAvatarId: session.avatarId,
          text,
          timestamp: now,
        };
        this.lobbyChat = [...this.lobbyChat.slice(-79), chatMsg];
        const payload: ServerWsMessage = {
          type: 'LOBBY_CHAT_MESSAGE',
          message: chatMsg,
        };
        for (const client of this.clients.values()) {
          this.send(client.ws, payload);
        }
        return;
      }
    }
  }

  handleDisconnect(ws: WebSocket): void {
    const session = this.clients.get(ws);
    this.clients.delete(ws);
    this.broadcastPresence();
    if (!session || !session.playerId || !session.roomId) return;

    const room = this.rooms.get(session.roomId);
    if (!room) return;
    const seat = room.seats.find((s) => s.playerId === session.playerId);
    if (!seat || seat.ws !== ws) return;

    seat.ws = null;
    seat.connected = false;
    seat.disconnectedAt = Date.now();

    if (room.gameState) {
      const gp = room.gameState.players.find((p) => p.id === seat.playerId);
      if (gp) gp.isConnected = false;
      this.broadcastGameState(room);
    }

    this.addSystemChat(room, `${seat.name} тимчасово відключився(лась).`);
    this.broadcastRoomUpdated(room);

    // Grace period: 60s in waiting lobby, 5 minutes during an active game
    const graceMs = room.status === 'playing' ? 300_000 : 60_000;
    const targetPlayerId = seat.playerId;
    seat.cleanupTimer = setTimeout(() => {
      const currentRoom = this.rooms.get(room.roomId);
      if (!currentRoom) return;
      const currentSeat = currentRoom.seats.find((s) => s.playerId === targetPlayerId);
      if (!currentSeat || currentSeat.connected) return;

      if (currentRoom.status === 'waiting') {
        this.removeSeatFromRoom(
          currentRoom,
          targetPlayerId,
          `${currentSeat.name} не повернувся(лась) і звільнив(ла) місце.`
        );
      } else if (currentRoom.seats.every((s) => !s.connected)) {
        for (const s of currentRoom.seats) {
          this.refundSeatBet(currentRoom, s);
        }
        this.rooms.delete(currentRoom.roomId);
        this.broadcastLobby();
      }
    }, graceMs);
  }
}
