import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  ClientGameView,
  ClientWsMessage,
  GameAction,
  GameVariant,
  OnlinePlayerSummary,
  RoomSummary,
  ServerWsMessage,
  StakeCategory,
} from '../shared/types';

export interface PlayerProfile {
  playerId: string;
  name: string;
  avatarId: string;
}

const PROFILE_STORAGE_KEY = 'durak_tab_profile_v1';
const SESSION_STORAGE_KEY = 'durak_tab_room_session_v1';

function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `p-${crypto.randomUUID()}`;
  }
  return `p-${Math.random().toString(36).slice(2, 11)}`;
}

export function loadOrCreateProfile(): PlayerProfile {
  try {
    const raw = sessionStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      if (parsed.playerId && parsed.name && parsed.avatarId) {
        return {
          playerId: parsed.playerId,
          name: parsed.name,
          avatarId: parsed.avatarId,
        };
      }
    }
  } catch {
    // Ignore storage access errors
  }
  const initial: PlayerProfile = {
    playerId: generatePlayerId(),
    name: 'Гравець',
    avatarId: 'maksym',
  };
  try {
    sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore
  }
  return initial;
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

interface StoredRoomSession {
  roomId: string;
  sessionToken: string;
  playerId: string;
}

function loadRoomSession(): StoredRoomSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRoomSession;
    if (parsed.roomId && parsed.sessionToken && parsed.playerId) return parsed;
  } catch {
    // Ignore
  }
  return null;
}

function saveRoomSession(session: StoredRoomSession | null): void {
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export function useOnlineClient(active: boolean, profile: PlayerProfile, initialBalance = 0) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const balanceRef = useRef<number | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [balance, setBalance] = useState<number>(10_000);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [currentRoom, setCurrentRoom] = useState<RoomSummary | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [lobbyChat, setLobbyChat] = useState<ChatMessage[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayerSummary[]>([]);
  const [gameView, setGameView] = useState<ClientGameView | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sendMessage = useCallback((msg: ClientWsMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  useEffect(() => {
    if (!active) {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setConnectionStatus('disconnected');
      setOnlineCount(0);
      setOnlinePlayers([]);
      return;
    }

    let cancelled = false;

    const connect = (isReconnect = false) => {
      if (cancelled) return;
      setConnectionStatus(isReconnect ? 'reconnecting' : 'connecting');

      // GitHub Pages hosts only the client. The WebSocket game server runs separately on Render.
      const serverUrl = (import.meta.env.VITE_DURAK_SERVER_URL || 'https://hromada-durak-server.onrender.com').replace(/\/+$/, '');
      const wsUrl = `${serverUrl.replace(/^http/, 'ws')}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        reconnectAttemptRef.current = 0;
        setConnectionStatus('connected');

        const p = profileRef.current;
        ws.send(
          JSON.stringify({
            type: 'HELLO',
            playerId: p.playerId,
            name: p.name,
            avatarId: p.avatarId,
            initialBalance,
          } satisfies ClientWsMessage)
        );

        // Automatically attempt room session restore if we were seated
        const saved = loadRoomSession();
        if (saved && saved.playerId === p.playerId) {
          ws.send(
            JSON.stringify({
              type: 'RECONNECT_ROOM',
              roomId: saved.roomId,
              playerId: saved.playerId,
              sessionToken: saved.sessionToken,
            } satisfies ClientWsMessage)
          );
        }
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        let msg: ServerWsMessage;
        try {
          msg = JSON.parse(event.data as string) as ServerWsMessage;
        } catch {
          return;
        }

        switch (msg.type) {
          case 'WELCOME': {
            // The host game is the persistent wallet. Reconcile any newer server-side
            // Durak balance back into the host save after reconnects/page reloads.
            const hostBalance = Math.max(0, Math.floor(Number(initialBalance) || 0));
            const delta = msg.balance - hostBalance;
            balanceRef.current = msg.balance;
            setBalance(msg.balance);
            if (delta !== 0 && window.parent !== window) {
              window.parent.postMessage({ type: 'DURAK_BALANCE_DELTA', delta }, window.location.origin);
            }
            break;
          }
          case 'BALANCE_UPDATED': {
            const previous = balanceRef.current;
            balanceRef.current = msg.balance;
            setBalance(msg.balance);
            const delta = previous === null ? 0 : msg.balance - previous;
            if (delta !== 0 && window.parent !== window) {
              window.parent.postMessage({ type: 'DURAK_BALANCE_DELTA', delta }, window.location.origin);
            }
            break;
          }
          case 'ONLINE_PRESENCE':
            setOnlineCount(msg.onlineCount);
            setOnlinePlayers(msg.players);
            break;
          case 'ROOMS_LIST':
            setRooms(msg.rooms);
            break;
          case 'ROOM_JOINED':
            setCurrentRoom(msg.room);
            setChat(msg.chat);
            setGameView(msg.gameView);
            balanceRef.current = msg.balance;
            setBalance(msg.balance);
            setErrorMessage(null);
            saveRoomSession({
              roomId: msg.room.roomId,
              sessionToken: msg.sessionToken,
              playerId: profileRef.current.playerId,
            });
            break;
          case 'ROOM_UPDATED':
            setCurrentRoom(msg.room);
            break;
          case 'GAME_STATE':
            setGameView(msg.gameView);
            break;
          case 'CHAT_MESSAGE':
            setChat((prev) =>
              prev.some((m) => m.id === msg.message.id)
                ? prev
                : [...prev.slice(-79), msg.message]
            );
            break;
          case 'LOBBY_CHAT_HISTORY':
            setLobbyChat(msg.messages);
            break;
          case 'LOBBY_CHAT_MESSAGE':
            setLobbyChat((prev) =>
              prev.some((m) => m.id === msg.message.id)
                ? prev
                : [...prev.slice(-79), msg.message]
            );
            break;
          case 'ROOM_LEFT':
            setCurrentRoom(null);
            setGameView(null);
            setChat([]);
            saveRoomSession(null);
            ws.send(JSON.stringify({ type: 'LIST_ROOMS' } satisfies ClientWsMessage));
            break;
          case 'ROOM_DELETED':
            setCurrentRoom(null);
            setGameView(null);
            setChat([]);
            saveRoomSession(null);
            setErrorMessage(msg.message);
            ws.send(JSON.stringify({ type: 'LIST_ROOMS' } satisfies ClientWsMessage));
            break;
          case 'ERROR':
            if (msg.code === 'ROOM_EXPIRED' || msg.code === 'RECONNECT_DENIED') {
              saveRoomSession(null);
              setCurrentRoom(null);
              setGameView(null);
            }
            setErrorMessage(msg.message);
            break;
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        wsRef.current = null;
        const attempt = reconnectAttemptRef.current++;
        const delay = Math.min(5000, 800 * Math.pow(1.5, attempt));
        setConnectionStatus('reconnecting');
        reconnectTimerRef.current = setTimeout(() => {
          connect(true);
        }, delay);
      };

      ws.onerror = () => {
        // Error triggers onclose which handles reconnect
      };
    };

    connect(false);

    pingIntervalRef.current = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'PING' } satisfies ClientWsMessage));
      }
    }, 20_000);

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [active, profile.playerId, initialBalance]);

  useEffect(() => {
    if (!active) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'UPDATE_PROFILE',
          name: profile.name,
          avatarId: profile.avatarId,
        } satisfies ClientWsMessage)
      );
    }
  }, [active, profile.name, profile.avatarId]);

  const refreshRooms = useCallback(() => {
    sendMessage({ type: 'LIST_ROOMS' });
  }, [sendMessage]);

  const createRoom = useCallback(
    (payload: {
      title: string;
      variant: GameVariant;
      stakeCategory: StakeCategory;
      stakeAmount: number;
      maxPlayers: 2 | 3 | 4 | 5;
      isPrivate: boolean;
      password?: string;
    }) => {
      sendMessage({
        type: 'CREATE_ROOM',
        ...payload,
        playerId: profile.playerId,
        name: profile.name,
        avatarId: profile.avatarId,
      });
    },
    [sendMessage, profile]
  );

  const joinRoom = useCallback(
    (roomId: string, password?: string) => {
      sendMessage({
        type: 'JOIN_ROOM',
        roomId,
        password,
        playerId: profile.playerId,
        name: profile.name,
        avatarId: profile.avatarId,
      });
    },
    [sendMessage, profile]
  );

  const leaveRoom = useCallback(() => {
    if (!currentRoom) return;
    sendMessage({ type: 'LEAVE_ROOM', roomId: currentRoom.roomId });
  }, [sendMessage, currentRoom]);

  const deleteRoom = useCallback(
    (roomId?: string) => {
      const targetId = roomId ?? currentRoom?.roomId;
      if (!targetId) return;
      sendMessage({ type: 'DELETE_ROOM', roomId: targetId });
    },
    [sendMessage, currentRoom]
  );

  const placeBet = useCallback(() => {
    if (!currentRoom) return;
    sendMessage({ type: 'PLACE_BET', roomId: currentRoom.roomId });
  }, [sendMessage, currentRoom]);

  const cancelBet = useCallback(() => {
    if (!currentRoom) return;
    sendMessage({ type: 'CANCEL_BET', roomId: currentRoom.roomId });
  }, [sendMessage, currentRoom]);

  const claimBonus = useCallback(() => {
    sendMessage({ type: 'CLAIM_BONUS' });
  }, [sendMessage]);

  const toggleReady = useCallback(() => {
    if (!currentRoom) return;
    sendMessage({ type: 'TOGGLE_READY', roomId: currentRoom.roomId });
  }, [sendMessage, currentRoom]);

  const startGame = useCallback(() => {
    if (!currentRoom) return;
    sendMessage({ type: 'START_GAME', roomId: currentRoom.roomId });
  }, [sendMessage, currentRoom]);

  const restartGame = useCallback(() => {
    if (!currentRoom) return;
    sendMessage({ type: 'RESTART_GAME', roomId: currentRoom.roomId });
  }, [sendMessage, currentRoom]);

  const sendGameAction = useCallback(
    (action: GameAction) => {
      if (!currentRoom) return;
      sendMessage({ type: 'GAME_ACTION', roomId: currentRoom.roomId, action });
    },
    [sendMessage, currentRoom]
  );

  const sendChat = useCallback(
    (text: string) => {
      if (!currentRoom) return;
      sendMessage({ type: 'SEND_CHAT', roomId: currentRoom.roomId, text });
    },
    [sendMessage, currentRoom]
  );

  const sendLobbyChat = useCallback(
    (text: string) => {
      sendMessage({ type: 'SEND_LOBBY_CHAT', text });
    },
    [sendMessage]
  );

  return {
    connectionStatus,
    balance,
    rooms,
    currentRoom,
    chat,
    lobbyChat,
    onlineCount,
    onlinePlayers,
    gameView,
    errorMessage,
    clearError,
    refreshRooms,
    createRoom,
    joinRoom,
    leaveRoom,
    deleteRoom,
    placeBet,
    cancelBet,
    claimBonus,
    toggleReady,
    startGame,
    restartGame,
    sendGameAction,
    sendChat,
    sendLobbyChat,
  };
}
