import { useCallback, useEffect, useMemo, useState } from 'react';
import { GameTable } from './components/GameTable';
import { MainMenu } from './components/MainMenu';
import { OfflineSetup } from './components/OfflineSetup';
import { OnlineLobby } from './components/OnlineLobby';
import { ProfileModal } from './components/ProfileModal';
import { RulesModal } from './components/RulesModal';
import type { CharacterProfile } from './data/characters';
import {
  loadOrCreateProfile,
  saveProfile,
  useOnlineClient,
  type PlayerProfile,
} from './hooks/useOnlineClient';
import { decideBotAction } from './shared/durakAi';
import {
  applyGameAction,
  createInitialGameState,
  projectGameView,
} from './shared/durakEngine';
import type { DifficultyLevel, DurakGameState, GameAction, GameVariant } from './shared/types';
import { soundFx } from './utils/sound';

type AppScreen = 'menu' | 'offline-setup' | 'offline-game' | 'online-lobby';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [profile, setProfile] = useState<PlayerProfile>(() => loadOrCreateProfile());
  const [hostInitialBalance, setHostInitialBalance] = useState<number | null>(null);

  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'DURAK_READY' }, window.location.origin);
    }
    const receiveHostAccount = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data;
      if (!data || data.type !== 'DURAK_HOST_INIT') return;
      if (typeof data.playerId !== 'string' || !data.playerId.trim()) return;
      const nextProfile: PlayerProfile = {
        playerId: data.playerId.slice(0, 64),
        name: typeof data.name === 'string' ? data.name.trim().slice(0, 24) || 'Гравець' : 'Гравець',
        avatarId: typeof data.avatarId === 'string' ? data.avatarId.slice(0, 2048) || 'maksym' : 'maksym',
      };
      setProfile(nextProfile);
      saveProfile(nextProfile);
      if (Number.isFinite(data.balance)) setHostInitialBalance(Math.max(0, Math.floor(data.balance)));
    };
    window.addEventListener('message', receiveHostAccount);
    return () => window.removeEventListener('message', receiveHostAccount);
  }, []);
  const [muted, setMuted] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Offline state
  const [offlineOpponents, setOfflineOpponents] = useState<CharacterProfile[]>([]);
  const [offlineDifficulty, setOfflineDifficulty] = useState<DifficultyLevel>('medium');
  const [offlineVariant, setOfflineVariant] = useState<GameVariant>('podkidnoy');
  const [offlineState, setOfflineState] = useState<DurakGameState | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const onlineActive = screen === 'online-lobby';
  const online = useOnlineClient(onlineActive, profile, hostInitialBalance ?? 0);

  const handleSaveProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      if (!next) soundFx.playClick();
      return next;
    });
  }, []);

  const startOfflineMatch = useCallback(
    (opponents: CharacterProfile[], difficulty: DifficultyLevel, variant: GameVariant) => {
      setOfflineOpponents(opponents);
      setOfflineDifficulty(difficulty);
      setOfflineVariant(variant);
      const initial = createInitialGameState(
        [
          {
            id: profile.playerId,
            name: profile.name,
            avatarId: profile.avatarId,
            isBot: false,
          },
          ...opponents.map((opp, idx) => ({
            id: `bot-${opp.id}-${idx}`,
            name: opp.name,
            avatarId: opp.id,
            isBot: true,
            personality: opp.personality,
          })),
        ],
        variant
      );
      setOfflineState(initial);
      setOfflineError(null);
      setScreen('offline-game');
    },
    [profile]
  );

  const handleOfflineAction = useCallback(
    (action: GameAction) => {
      setOfflineState((prev) => {
        if (!prev) return prev;
        const res = applyGameAction(prev, profile.playerId, action);
        if (!res.ok) {
          setOfflineError(res.error);
          return prev;
        }
        setOfflineError(null);
        return res.state;
      });
    },
    [profile.playerId]
  );

  // Fair AI turn driver: bots see ONLY projectGameView(state, bot.id)
  useEffect(() => {
    if (screen !== 'offline-game' || !offlineState || offlineState.boutPhase === 'GAME_OVER') {
      return;
    }

    let nextBotId: string | null = null;
    let nextBotAction: GameAction | null = null;

    const totalPlayers = offlineState.players.length;
    const defender = offlineState.players[offlineState.defenderIndex];

    if (
      defender &&
      defender.isBot &&
      !defender.isOut &&
      offlineState.boutPhase === 'ATTACKING' &&
      offlineState.table.some((p) => p.defense === null)
    ) {
      const botView = projectGameView(offlineState, defender.id);
      const action = decideBotAction(botView, defender.personality, offlineDifficulty);
      if (action) {
        nextBotId = defender.id;
        nextBotAction = action;
      }
    }

    if (!nextBotAction) {
      for (let offset = 0; offset < totalPlayers; offset++) {
        const idx = (offlineState.attackerIndex + offset) % totalPlayers;
        const p = offlineState.players[idx];
        if (!p.isBot || p.isOut) continue;
        const botView = projectGameView(offlineState, p.id);
        const action = decideBotAction(botView, p.personality, offlineDifficulty);
        if (action) {
          nextBotId = p.id;
          nextBotAction = action;
          break;
        }
      }
    }

    if (!nextBotId || !nextBotAction) return;

    const delay = nextBotAction.type === 'pass' || nextBotAction.type === 'finishTake' ? 750 : 620;
    const timer = setTimeout(() => {
      setOfflineState((prev) => {
        if (!prev || prev.boutPhase === 'GAME_OVER' || !nextBotId || !nextBotAction) return prev;
        const res = applyGameAction(prev, nextBotId, nextBotAction);
        return res.ok ? res.state : prev;
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [screen, offlineState, offlineDifficulty]);

  const offlineClientView = useMemo(() => {
    if (!offlineState) return null;
    return projectGameView(offlineState, profile.playerId);
  }, [offlineState, profile.playerId]);

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          profile={profile}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenOffline={() => setScreen('offline-setup')}
          onOpenOnline={() => setScreen('online-lobby')}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {screen === 'offline-setup' && (
        <OfflineSetup
          profile={profile}
          initialDifficulty={offlineDifficulty}
          initialVariant={offlineVariant}
          onBack={() => setScreen('menu')}
          onStartOffline={startOfflineMatch}
          onOpenProfile={() => setProfileOpen(true)}
        />
      )}

      {screen === 'offline-game' && offlineClientView && (
        <GameTable
          mode="offline"
          difficulty={offlineDifficulty}
          gameView={offlineClientView}
          muted={muted}
          onToggleMute={handleToggleMute}
          onAction={handleOfflineAction}
          onExit={() => {
            setOfflineState(null);
            setOfflineError(null);
            setScreen('offline-setup');
          }}
          onRestart={() => startOfflineMatch(offlineOpponents, offlineDifficulty, offlineVariant)}
          canRestart={true}
          onOpenRules={() => setRulesOpen(true)}
          errorMessage={offlineError}
          onClearError={() => setOfflineError(null)}
        />
      )}

      {screen === 'online-lobby' &&
        (online.gameView ? (
          <GameTable
            mode="online"
            balance={online.balance}
            gameView={online.gameView}
            muted={muted}
            onToggleMute={handleToggleMute}
            onAction={online.sendGameAction}
            onExit={online.leaveRoom}
            onRestart={online.restartGame}
            canRestart={online.currentRoom?.ownerId === profile.playerId}
            onOpenRules={() => setRulesOpen(true)}
            connectionStatus={online.connectionStatus}
            errorMessage={online.errorMessage}
            onClearError={online.clearError}
            chat={online.chat}
            onSendChat={online.sendChat}
          />
        ) : (
          <OnlineLobby
            profile={profile}
            balance={online.balance}
            connectionStatus={online.connectionStatus}
            rooms={online.rooms}
            currentRoom={online.currentRoom}
            chat={online.chat}
            lobbyChat={online.lobbyChat}
            onlineCount={online.onlineCount}
            onlinePlayers={online.onlinePlayers}
            errorMessage={online.errorMessage}
            onClearError={online.clearError}
            onBack={() => setScreen('menu')}
            onOpenProfile={() => setProfileOpen(true)}
            onRefreshRooms={online.refreshRooms}
            onCreateRoom={online.createRoom}
            onJoinRoom={online.joinRoom}
            onLeaveRoom={online.leaveRoom}
            onDeleteRoom={online.deleteRoom}
            onPlaceBet={online.placeBet}
            onCancelBet={online.cancelBet}
            onClaimBonus={online.claimBonus}
            onStartGame={online.startGame}
            onSendChat={online.sendChat}
            onSendLobbyChat={online.sendLobbyChat}
          />
        ))}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <ProfileModal
        open={profileOpen}
        profile={profile}
        onSave={handleSaveProfile}
        onClose={() => setProfileOpen(false)}
      />
    </>
  );
}
