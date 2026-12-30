import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, ensureAuth } from './firebase.js';
import { defaultRulePack, getRulePack } from './rulePack.js';
import {
  canStartWithRoleCounts,
  defaultRoleCounts,
  nextLobbyRoleCounts,
  roleIdsFromCounts,
  type RoleCounts,
} from '@utsukemono/core';
import {
  buildStartPayload,
  shuffleAssignments,
} from './gameHost.js';
import { usePhaseDriver } from './hooks/usePhaseDriver.js';
import { useRoomRecord } from './container/useRoomRecord.js';
import type { CopyContext } from './copy/index.js';
import type { EntryPath } from './presentation/types.js';
import {
  deriveCapabilityRegions,
  deriveLayoutZones,
  deriveScreenId,
} from './presentation/index.js';
import {
  assignmentsStorageKey,
  clearHostAssignments,
  clearRoomSession,
  hasHostAssignments,
  readRoomSession,
  writeRoomSession,
} from './session/roomSession.js';
import { decideResumePlayerTouch } from './session/resumePlayer.js';
import {
  EntryView,
  InRoomView,
  LobbyView,
  MatchView,
  PLAYER_COLOR_OPTIONS,
  ResultsView,
  RoomShell,
  type PlayerColor,
} from './views/index.js';

function roomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export function App() {
  const [uid, setUid] = useState<string | null>(null);
  const [roomId, setRoomId] = useState('');
  const [joinedRoomId, setJoinedRoomId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [color, setColor] = useState<PlayerColor>(PLAYER_COLOR_OPTIONS[0]!);
  const [error, setError] = useState<string | null>(null);
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [entryPath, setEntryPathState] = useState<EntryPath>('pick');
  const resumePlayerTouchedRef = useRef(false);

  const setEntryPath = useCallback((path: EntryPath) => {
    setEntryPathState(path);
    const current =
      window.history.state?.entryPath === 'host' || window.history.state?.entryPath === 'join'
        ? window.history.state.entryPath
        : 'pick';
    if (path === current) return;
    if (path === 'pick') {
      window.history.replaceState({ entryPath: 'pick' }, '');
      return;
    }
    window.history.pushState({ entryPath: path }, '');
  }, []);

  const record = useRoomRecord({
    joinedRoomId,
    uid,
    resolveRulePack: getRulePack,
  });

  const rulePack = useMemo(
    () => getRulePack(record.room?.meta.rulePackId ?? defaultRulePack.id),
    [record.room?.meta.rulePackId],
  );

  const presentationInput = useMemo(
    () => ({
      joinedRoomId,
      uid,
      myRoleId: record.myRoleId,
      divineLatest: record.divineLatest,
      busy,
      roomListenState: record.roomListenState,
      room: record.room,
      players: record.players,
    }),
    [joinedRoomId, uid, record, busy],
  );

  const screenProjection = useMemo(
    () => deriveScreenId(presentationInput),
    [presentationInput],
  );

  const capabilityRegions = useMemo(
    () => deriveCapabilityRegions(presentationInput, rulePack),
    [presentationInput, rulePack],
  );

  const layoutZones = useMemo(
    () => deriveLayoutZones(screenProjection, presentationInput, capabilityRegions, entryPath),
    [screenProjection, presentationInput, capabilityRegions, entryPath],
  );

  useEffect(() => {
    window.history.replaceState({ entryPath: 'pick' }, '');
    const onPopState = (event: PopStateEvent) => {
      const path = event.state?.entryPath;
      setEntryPathState(path === 'host' || path === 'join' ? path : 'pick');
    };
    window.addEventListener('popstate', onPopState);
    void ensureAuth().then((id) => {
      setUid(id);
      const saved = readRoomSession();
      if (saved) {
        setJoinedRoomId(saved.roomId);
        setRoomId(saved.roomId);
        setDisplayName(saved.displayName);
        setColor(saved.color as PlayerColor);
      }
    });
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const leaveRoom = useCallback(() => {
    const code = joinedRoomId;
    if (code) clearHostAssignments(code);
    clearRoomSession();
    resumePlayerTouchedRef.current = false;
    setJoinedRoomId(null);
    setRoomId('');
    setDisplayName('');
    setColor(PLAYER_COLOR_OPTIONS[0]!);
    setTargetId('');
    setError(null);
    setBusy(false);
    setEntryPathState('pick');
    window.history.replaceState({ entryPath: 'pick' }, '');
  }, [joinedRoomId]);

  useEffect(() => {
    if (!uid || !joinedRoomId || record.roomListenState !== 'ready' || !record.room) return;
    if (resumePlayerTouchedRef.current) return;

    const playerRowExists = record.players.some((p) => p.id === uid);
    const decision = decideResumePlayerTouch({
      playerRowExists,
      roomStatus: record.room.status as 'waiting' | 'playing' | 'finished',
    });

    if (decision.action === 'restore_session_only') {
      resumePlayerTouchedRef.current = true;
      return;
    }

    resumePlayerTouchedRef.current = true;
    const name = displayName.trim();
    if (!name) return;
    void setDoc(
      doc(db, 'rooms', joinedRoomId, 'players', uid),
      {
        displayName: name,
        color,
        isAlive: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    ).catch((e) => {
      setError(e instanceof Error ? e.message : '再接続に失敗しました');
    });
  }, [
    uid,
    joinedRoomId,
    record.roomListenState,
    record.room,
    record.players,
    displayName,
    color,
  ]);

  const copyContext: CopyContext = useMemo(
    () => ({
      rulePack,
      playerName: (playerId: string) =>
        record.players.find((p) => p.id === playerId)?.displayName ?? playerId.slice(0, 6),
    }),
    [rulePack, record.players],
  );

  const hostAssignments = useMemo(() => {
    if (!joinedRoomId || !hasHostAssignments(joinedRoomId)) return null;
    const raw = sessionStorage.getItem(assignmentsStorageKey(joinedRoomId));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as { playerId: string; roleId: string }[];
    } catch {
      return null;
    }
  }, [joinedRoomId, record.room?.progress?.version, record.room?.phase]);

  const isStartTerminal = Boolean(hostAssignments);

  const [driverError, setDriverError] = useState<string | null>(null);

  usePhaseDriver({
    db,
    enabled: isStartTerminal,
    roomId: joinedRoomId,
    hostUid: uid,
    room: record.room,
    players: record.players,
    rulePack,
    assignments: hostAssignments,
    setDriverError,
  });

  const createRoom = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      const id = await ensureAuth();
      setUid(id);
      const code = roomCode();
      await setDoc(doc(db, 'rooms', code), {
        status: 'waiting',
        phase: null,
        day: 0,
        settings: {
          ...defaultRulePack.defaultSettings,
          roleCounts: defaultRoleCounts(1),
        },
        publicState: {},
        meta: {
          rulePackId: defaultRulePack.id,
          hostPlayerId: id,
        },
        progress: { version: 0 },
      });
      await setDoc(doc(db, 'rooms', code, 'players', id), {
        displayName: displayName.trim() || 'ホスト',
        color,
        isAlive: true,
        updatedAt: serverTimestamp(),
      });
      setJoinedRoomId(code);
      setRoomId(code);
      writeRoomSession({
        v: 1,
        roomId: code,
        displayName: displayName.trim() || 'ホスト',
        color,
      });
      resumePlayerTouchedRef.current = true;
    } catch (e) {
      setError(e instanceof Error ? e.message : '部屋作成に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [color, displayName]);

  const joinRoom = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      const id = await ensureAuth();
      setUid(id);
      const code = roomId.trim().toUpperCase();
      const roomSnap = await getDoc(doc(db, 'rooms', code));
      if (!roomSnap.exists()) throw new Error('部屋が見つかりません');
      const name = displayName.trim();
      if (!name) throw new Error('表示名を入力してください');
      const dup = query(
        collection(db, 'rooms', code, 'players'),
        where('displayName', '==', name),
      );
      const dupSnap = await getDocs(dup);
      const taken = dupSnap.docs.some((d) => d.id !== id);
      if (taken) throw new Error('同じ表示名が既に使われています');
      await setDoc(
        doc(db, 'rooms', code, 'players', id),
        {
          displayName: name,
          color,
          isAlive: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setJoinedRoomId(code);
      writeRoomSession({
        v: 1,
        roomId: code,
        displayName: name,
        color,
      });
      resumePlayerTouchedRef.current = true;
    } catch (e) {
      setError(e instanceof Error ? e.message : '入室に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [color, displayName, roomId]);

  const startGame = useCallback(async () => {
    if (!joinedRoomId || !uid || record.players.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const roleCounts =
        record.room?.settings.roleCounts ?? defaultRoleCounts(record.players.length);
      if (!canStartWithRoleCounts(roleCounts, record.players.length)) {
        setError('役職の人数を参加者数に合わせてください');
        setBusy(false);
        return;
      }
      const assignments = shuffleAssignments(
        record.players.map((p) => p.id),
        roleIdsFromCounts(roleCounts),
      );
      const { secrets } = await buildStartPayload(assignments);
      sessionStorage.setItem(
        assignmentsStorageKey(joinedRoomId),
        JSON.stringify(assignments),
      );
      for (const a of assignments) {
        await setDoc(doc(db, 'rooms', joinedRoomId, 'players', a.playerId, 'secrets', 'role'), {
          encryptedRole: secrets[a.playerId]!.ciphertext,
          roleDecryptionMaterial: secrets[a.playerId],
        });
      }
      await updateDoc(doc(db, 'rooms', joinedRoomId), {
        status: 'playing',
        phase: 'night',
        day: 1,
        'progress.version': 1,
        'progress.phaseStartedAt': serverTimestamp(),
      });
      const self = assignments.find((a) => a.playerId === uid);
      if (self) record.setMyRoleId(self.roleId);
    } catch (e) {
      setError(e instanceof Error ? e.message : '開始に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [joinedRoomId, record, uid]);

  const submitNight = useCallback(async () => {
    if (!joinedRoomId || !uid || !targetId) return;
    await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', uid), {
      nightAction: { targetId },
      updatedAt: serverTimestamp(),
    });
  }, [joinedRoomId, targetId, uid]);

  const skipNight = useCallback(async () => {
    if (!joinedRoomId || !uid) return;
    await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', uid), {
      nightAction: { skip: true },
      updatedAt: serverTimestamp(),
    });
  }, [joinedRoomId, uid]);

  const submitVote = useCallback(async () => {
    if (!joinedRoomId || !uid || !targetId) return;
    await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', uid), {
      voteTarget: targetId,
      updatedAt: serverTimestamp(),
    });
  }, [joinedRoomId, targetId, uid]);

  const updateLobbySettings = useCallback(
    async (settings: typeof defaultRulePack.defaultSettings) => {
      if (!joinedRoomId || !uid || record.room?.status !== 'waiting') return;
      await updateDoc(doc(db, 'rooms', joinedRoomId), {
        settings: {
          ...defaultRulePack.defaultSettings,
          ...settings,
          roleCounts: settings.roleCounts ?? defaultRulePack.defaultSettings.roleCounts,
        },
      });
    },
    [joinedRoomId, record.room, uid],
  );

  const lastLobbyPlayerCount = useRef<number | null>(null);
  useEffect(() => {
    if (!joinedRoomId || record.room?.status !== 'waiting') {
      lastLobbyPlayerCount.current = null;
      return;
    }
    if (uid !== record.room.meta.hostPlayerId) return;
    const playerCount = record.players.length;
    const previousCount = lastLobbyPlayerCount.current;
    lastLobbyPlayerCount.current = playerCount;
    const next = nextLobbyRoleCounts({
      current: record.room.settings.roleCounts,
      playerCount,
      previousPlayerCount: previousCount,
    });
    if (!next) return;
    void updateLobbySettings({ ...record.room.settings, roleCounts: next });
  }, [joinedRoomId, record.players.length, record.room, uid, updateLobbySettings]);

  const displayedError = error ?? driverError;

  if (screenProjection.screen === 'entry') {
    return (
      <EntryView
        layoutZones={layoutZones}
        entryPath={entryPath}
        displayName={displayName}
        color={color}
        roomId={roomId}
        busy={busy}
        error={displayedError}
        colorOptions={PLAYER_COLOR_OPTIONS}
        onEntryPathChange={setEntryPath}
        onDisplayNameChange={setDisplayName}
        onColorChange={setColor}
        onRoomIdChange={setRoomId}
        onCreateRoom={() => void createRoom()}
        onJoinRoom={() => void joinRoom()}
      />
    );
  }

  const roomShellWide =
    screenProjection.screen === 'lobby' || screenProjection.screen.startsWith('match/');

  if (screenProjection.screen === 'in_room') {
    return (
      <RoomShell
        showShellHeader={layoutZones['layout:shell-header']}
        roomCode={joinedRoomId}
        error={displayedError}
        warn={null}
        onLeaveRoom={leaveRoom}
      >
        <InRoomView guard={screenProjection.guard} />
      </RoomShell>
    );
  }

  return (
    <RoomShell
      wide={roomShellWide}
      showShellHeader={layoutZones['layout:shell-header']}
      roomCode={joinedRoomId}
      error={displayedError}
      warn={null}
      onLeaveRoom={leaveRoom}
      startGame={
        screenProjection.screen === 'lobby'
          ? {
              disabled:
                busy ||
                !canStartWithRoleCounts(
                  record.room?.settings.roleCounts ?? defaultRoleCounts(record.players.length),
                  record.players.length,
                ),
              onStartGame: () => void startGame(),
            }
          : null
      }
    >
      {screenProjection.screen === 'lobby' && record.room && (() => {
        const lobbyRoom = record.room;
        return (
        <LobbyView
          layoutZones={layoutZones}
          room={lobbyRoom}
          players={record.players}
          rulePack={rulePack}
          onUpdateTiePolicy={(policy) =>
            void updateLobbySettings({ ...lobbyRoom.settings, tieVotePolicy: policy })
          }
          onUpdatePhaseDurations={(phaseDurationsSeconds) =>
            void updateLobbySettings({ ...lobbyRoom.settings, phaseDurationsSeconds })
          }
          onUpdateSeerFirstNight={(seerActsOnFirstNight) =>
            void updateLobbySettings({ ...lobbyRoom.settings, seerActsOnFirstNight })
          }
          onUpdateRoleCounts={(roleCounts) =>
            void updateLobbySettings({ ...lobbyRoom.settings, roleCounts })
          }
        />
        );
      })()}

      {screenProjection.screen.startsWith('match/') && record.room && (
        <MatchView
          layoutZones={layoutZones}
          screen={screenProjection.screen as 'match/night' | 'match/day' | 'match/vote'}
          room={record.room}
          players={record.players}
          rulePack={rulePack}
          uid={uid}
          myRoleId={record.myRoleId}
          capabilityRegions={capabilityRegions}
          divineLatest={record.divineLatest}
          recentEvents={record.recentEvents}
          copyContext={copyContext}
          targetId={targetId}
          busy={busy}
          onTargetIdChange={setTargetId}
          onSubmitNight={() => void submitNight()}
          onSkipNight={() => void skipNight()}
          onSubmitVote={() => void submitVote()}
        />
      )}

      {screenProjection.screen === 'results' && record.room && (
        <ResultsView layoutZones={layoutZones} room={record.room} rulePack={rulePack} />
      )}
    </RoomShell>
  );
}