import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { GameEvent } from '@utsukemono/core';
import { decryptRole } from '@utsukemono/core';
import { auth, db, ensureAuth } from './firebase.js';
import { defaultRulePack, getRulePack } from './rulePack.js';
import {
  buildStartPayload,
  shuffleAssignments,
  type PlayerRow,
} from './gameHost.js';
import { commitHostAdvance } from './hostAdvanceTransaction.js';
import {
  deriveCapabilityRegions,
  deriveScreenId,
  type DivineReveal,
  type RoomListenState,
  type RoomSnapshot,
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

const COLORS = ['#e85d4c', '#4cae8f', '#5b8def', '#e8b84a', '#b06ad4', '#6ad4b0'];

const HOST_NO_ASSIGNMENTS_MSG =
  'ホスト用配役がこの端末にありません。フェーズ進行はゲームを開始した端末でのみ行えます。';

function roomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export function App() {
  const [uid, setUid] = useState<string | null>(null);
  const [roomId, setRoomId] = useState('');
  const [joinedRoomId, setJoinedRoomId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [color, setColor] = useState(COLORS[0]!);
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [roomListenState, setRoomListenState] = useState<RoomListenState>('pending');
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [myRoleId, setMyRoleId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [recentEvents, setRecentEvents] = useState<
    { id: string; payload: { events?: GameEvent[] } }[]
  >([]);
  const [divineLatest, setDivineLatest] = useState<DivineReveal | null>(null);
  const resumePlayerTouchedRef = useRef(false);

  const rulePack = useMemo(
    () => getRulePack(room?.meta.rulePackId ?? defaultRulePack.id),
    [room?.meta.rulePackId],
  );

  const presentationInput = useMemo(
    () => ({
      joinedRoomId,
      uid,
      myRoleId,
      divineLatest,
      busy,
      roomListenState,
      room,
      players,
    }),
    [
      joinedRoomId,
      uid,
      myRoleId,
      divineLatest,
      busy,
      roomListenState,
      room,
      players,
    ],
  );

  const screenProjection = useMemo(
    () => deriveScreenId(presentationInput),
    [presentationInput],
  );

  const capabilityRegions = useMemo(
    () => deriveCapabilityRegions(presentationInput, rulePack),
    [presentationInput, rulePack],
  );

  useEffect(() => {
    void ensureAuth().then((id) => {
      setUid(id);
      const saved = readRoomSession();
      if (saved) {
        setJoinedRoomId(saved.roomId);
        setRoomId(saved.roomId);
        setDisplayName(saved.displayName);
        setColor(saved.color);
      }
    });
  }, []);

  const leaveRoom = useCallback(() => {
    const code = joinedRoomId;
    if (code) clearHostAssignments(code);
    clearRoomSession();
    resumePlayerTouchedRef.current = false;
    setJoinedRoomId(null);
    setRoomId('');
    setDisplayName('');
    setColor(COLORS[0]!);
    setRoom(null);
    setRoomListenState('pending');
    setPlayers([]);
    setMyRoleId(null);
    setTargetId('');
    setError(null);
    setBusy(false);
    setRecentEvents([]);
    setDivineLatest(null);
  }, [joinedRoomId]);

  useEffect(() => {
    if (!uid || !joinedRoomId || roomListenState !== 'ready' || !room) return;
    if (resumePlayerTouchedRef.current) return;

    const playerRowExists = players.some((p) => p.id === uid);
    const decision = decideResumePlayerTouch({
      playerRowExists,
      roomStatus: room.status as 'waiting' | 'playing' | 'finished',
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
  }, [uid, joinedRoomId, roomListenState, room, players, displayName, color]);

  const hostAssignmentsMissing =
    Boolean(joinedRoomId) &&
    capabilityRegions.host &&
    room?.status === 'playing' &&
    !hasHostAssignments(joinedRoomId!);

  const roomHeader = (
    <header className="room-header">
      <p className="tagline">
        部屋 {joinedRoomId} · {auth.currentUser?.uid?.slice(0, 6)}
      </p>
      <button type="button" className="secondary leave-room" onClick={leaveRoom}>
        退室
      </button>
    </header>
  );

  useEffect(() => {
    if (!joinedRoomId) {
      setRoomListenState('pending');
      return;
    }
    setRoomListenState('pending');
    const unsubRoom = onSnapshot(doc(db, 'rooms', joinedRoomId), (snap) => {
      if (snap.exists()) {
        setRoom(snap.data() as RoomSnapshot);
        setRoomListenState('ready');
      } else {
        setRoom(null);
        setRoomListenState('absent');
      }
    });
    const unsubPlayers = onSnapshot(
      collection(db, 'rooms', joinedRoomId, 'players'),
      (snap) => {
        setPlayers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlayerRow, 'id'>) })),
        );
      },
    );
    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [joinedRoomId]);

  useEffect(() => {
    if (!joinedRoomId) return;
    const q = query(
      collection(db, 'rooms', joinedRoomId, 'events'),
      orderBy('__name__'),
    );
    const unsub = onSnapshot(q, (snap) => {
      setRecentEvents(
        snap.docs.map((d) => ({
          id: d.id,
          payload: (d.data().payload ?? {}) as { events?: GameEvent[] },
        })),
      );
    });
    return () => unsub();
  }, [joinedRoomId]);

  useEffect(() => {
    if (!joinedRoomId || !uid) return;
    (async () => {
      const secretRef = doc(db, 'rooms', joinedRoomId, 'players', uid, 'secrets', 'role');
      const snap = await getDoc(secretRef);
      if (!snap.exists()) return;
      const data = snap.data();
      const material = (data?.roleDecryptionMaterial ?? data) as Parameters<
        typeof decryptRole
      >[0];
      const roleId = await decryptRole(material);
      setMyRoleId(roleId);
    })().catch(() => setMyRoleId(null));
  }, [joinedRoomId, uid, room?.status]);

  const myRole = myRoleId
    ? rulePack.roles.find((r) => r.id === myRoleId)
    : undefined;

  useEffect(() => {
    if (!joinedRoomId || !uid || myRole?.nightActionKind !== 'divine') {
      setDivineLatest(null);
      return;
    }
    const ref = doc(db, 'rooms', joinedRoomId, 'players', uid, 'secrets', 'divine');
    const unsub = onSnapshot(ref, (snap) => {
      if (!snap.exists()) {
        setDivineLatest(null);
        return;
      }
      const latest = snap.data().latest as typeof divineLatest;
      setDivineLatest(latest ?? null);
    });
    return () => unsub();
  }, [joinedRoomId, uid, myRole?.nightActionKind]);

  const playerName = useCallback(
    (playerId: string) =>
      players.find((p) => p.id === playerId)?.displayName ?? playerId.slice(0, 6),
    [players],
  );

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
        settings: defaultRulePack.defaultSettings,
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
    if (!joinedRoomId || !capabilityRegions.host || players.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const roleIds = ['villager', 'werewolf', 'seer', 'bodyguard'].slice(
        0,
        players.length,
      );
      while (roleIds.length < players.length) roleIds.push('villager');
      const assignments = shuffleAssignments(
        players.map((p) => p.id),
        roleIds,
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
      });
      const self = assignments.find((a) => a.playerId === uid);
      if (self) setMyRoleId(self.roleId);
    } catch (e) {
      setError(e instanceof Error ? e.message : '開始に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [capabilityRegions.host, joinedRoomId, players, uid]);

  const submitNight = useCallback(async () => {
    if (!joinedRoomId || !uid || !targetId) return;
    await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', uid), {
      nightAction: { targetId },
      updatedAt: serverTimestamp(),
    });
  }, [joinedRoomId, targetId, uid]);

  const submitVote = useCallback(async () => {
    if (!joinedRoomId || !uid || !targetId) return;
    await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', uid), {
      voteTarget: targetId,
      updatedAt: serverTimestamp(),
    });
  }, [joinedRoomId, targetId, uid]);

  const updateTiePolicy = useCallback(
    async (tieVotePolicy: 'noExecutionOnTie' | 'randomAmongTied') => {
      if (!joinedRoomId || !capabilityRegions.host || room?.status !== 'waiting') return;
      await updateDoc(doc(db, 'rooms', joinedRoomId), {
        settings: { ...room.settings, tieVotePolicy },
      });
    },
    [capabilityRegions.host, joinedRoomId, room],
  );

  const hostAdvancePhase = useCallback(async () => {
    if (!joinedRoomId || !capabilityRegions.host || !room || !uid) return;
    if (!hasHostAssignments(joinedRoomId)) {
      setError(HOST_NO_ASSIGNMENTS_MSG);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const rawAssign = sessionStorage.getItem(assignmentsStorageKey(joinedRoomId));
      if (!rawAssign) throw new Error(HOST_NO_ASSIGNMENTS_MSG);
      const assignments = JSON.parse(rawAssign) as {
        playerId: string;
        roleId: string;
      }[];
      await commitHostAdvance({
        db,
        roomId: joinedRoomId,
        hostUid: uid,
        rulePack,
        assignments,
        playerIds: players.map((p) => p.id),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : '進行に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [capabilityRegions.host, joinedRoomId, players, room, rulePack, uid]);

  if (screenProjection.screen === 'entry') {
    return (
      <div className="app">
        <h1 className="brand">Utsukemono</h1>
        <p className="tagline">部屋制人狼 — 表示名と色だけで遊ぶ</p>
        {error && <p className="error">{error}</p>}
        <div className="card">
          <label htmlFor="name">表示名</label>
          <input
            id="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="たろう"
          />
          <label htmlFor="color">識別色</label>
          <select id="color" value={color} onChange={(e) => setColor(e.target.value)}>
            {COLORS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button type="button" disabled={busy} onClick={createRoom}>
            部屋を作る
          </button>
        </div>
        <div className="card">
          <label htmlFor="room">部屋コード</label>
          <input
            id="room"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            placeholder="ABC123"
          />
          <button type="button" className="secondary" disabled={busy} onClick={joinRoom}>
            入室
          </button>
        </div>
      </div>
    );
  }

  const showBackToEntry =
    screenProjection.screen === 'in_room' &&
    screenProjection.guard !== 'G:in_room_no_room_loading' &&
    screenProjection.guard !== 'G:auth_pending';

  if (screenProjection.screen === 'in_room') {
    return (
      <div className="app">
        <h1 className="brand">Utsukemono</h1>
        {roomHeader}
        {error && <p className="error">{error}</p>}
        <div className="card">
          <p className="phase">
            {screenProjection.guard === 'G:in_room_no_room_loading' && '部屋を読み込み中…'}
            {screenProjection.guard === 'G:in_room_no_room_missing' && '部屋が見つかりません'}
            {screenProjection.guard === 'G:auth_pending' && '認証中…'}
            {screenProjection.guard === 'G:playing_null_phase' && '部屋データが不正です（フェーズ）'}
            {screenProjection.guard === 'G:waiting_has_phase' && '部屋データが不正です（待機）'}
            {screenProjection.guard === 'G:finished_has_phase' && '部屋データが不正です（終了）'}
            {screenProjection.guard === 'G:in_room_no_room' && '部屋に接続できません'}
          </p>
          {showBackToEntry && (
            <button type="button" className="secondary" onClick={leaveRoom}>
              トップへ戻る
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <h1 className="brand">Utsukemono</h1>
      {roomHeader}
      {error && <p className="error">{error}</p>}
      {hostAssignmentsMissing && <p className="warn">{HOST_NO_ASSIGNMENTS_MSG}</p>}

      {screenProjection.screen === 'lobby' && room && (
        <>
          <div className="card">
            <p className="phase">待機中</p>
            <p>参加者 {players.length} 人</p>
            <ul className="players">
              {players.map((p) => (
                <li key={p.id}>
                  <span className="swatch" style={{ background: p.color }} />
                  {p.displayName}
                </li>
              ))}
            </ul>
            {capabilityRegions.host && (
              <>
                <label htmlFor="tie">同票時の処刑</label>
                <select
                  id="tie"
                  value={room.settings.tieVotePolicy}
                  onChange={(e) =>
                    void updateTiePolicy(
                      e.target.value as 'noExecutionOnTie' | 'randomAmongTied',
                    )
                  }
                >
                  <option value="noExecutionOnTie">同票なら処刑なし</option>
                  <option value="randomAmongTied">同票からランダム</option>
                </select>
                <button type="button" disabled={busy || players.length < 2} onClick={startGame}>
                  ゲーム開始（配役）
                </button>
              </>
            )}
          </div>
          <div className="card">
            <p>役職一覧（{rulePack.name}）</p>
            <div className="role-grid">
              {rulePack.roles.map((r) => (
                <div key={r.id} className="role-item">
                  <strong>{r.ui.label}</strong>
                  <span>{r.ui.description}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {screenProjection.screen.startsWith('match/') && room && (
        <>
          <div className="card">
            <p className="phase">
              {room.day}日目 ·{' '}
              {room.phase === 'night' ? '夜' : room.phase === 'day' ? '昼' : '投票'}
            </p>
            <ul className="players">
              {players.map((p) => (
                <li key={p.id}>
                  <span className="swatch" style={{ background: p.color }} />
                  {p.displayName}
                  {!p.isAlive && ' （死亡）'}
                </li>
              ))}
            </ul>
          </div>

          {(room.phase === 'night' || room.phase === 'vote') && (
            <div className="card">
              <strong>提出状況（生存者）</strong>
              <ul className="players">
                {players
                  .filter((p) => p.isAlive)
                  .map((p) => {
                    const submitted =
                      room.phase === 'night'
                        ? Boolean(p.nightAction?.targetId)
                        : Boolean(p.voteTarget);
                    return (
                      <li key={p.id}>
                        <span className="swatch" style={{ background: p.color }} />
                        {p.displayName}: {submitted ? '済' : '未'}
                      </li>
                    );
                  })}
              </ul>
            </div>
          )}

          {recentEvents.length > 0 && (
            <div className="card">
              <strong>直近の結果</strong>
              {(recentEvents.at(-1)?.payload.events ?? []).map((ev, idx) => {
                if (ev.type === 'night_resolved') {
                  const killed = ev.resolution.killedId;
                  return (
                    <p key={`n-${idx}`}>
                      夜の結果:{' '}
                      {killed
                        ? `${playerName(killed)} が襲撃されました`
                        : '犠牲者なし'}
                    </p>
                  );
                }
                if (ev.type === 'vote_resolved') {
                  const lines = Object.entries(ev.tally.tallies).map(
                    ([id, count]) => `${playerName(id)}: ${count}票`,
                  );
                  const elim = ev.tally.eliminatedId;
                  return (
                    <div key={`v-${idx}`}>
                      <p>投票: {lines.join(' / ') || '票なし'}</p>
                      <p>
                        処刑:{' '}
                        {elim ? playerName(elim) : 'なし'}
                        {ev.tally.tiedPlayerIds.length > 1
                          ? `（同票: ${ev.tally.tiedPlayerIds.map(playerName).join('・')}）`
                          : ''}
                      </p>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          )}

          {capabilityRegions.roleDivine && divineLatest && (
            <div className="card">
              <strong>占い結果（あなたのみ）</strong>
              <p>
                {divineLatest.day}日目: {playerName(divineLatest.targetId)} は
                {divineLatest.isWerewolf ? '人狼' : '人狼ではない'}
              </p>
            </div>
          )}

          {myRole && (
            <div className="card">
              <strong>あなたの役職</strong>
              <p style={{ color: 'var(--accent-soft)', fontSize: '1.2rem' }}>
                {myRole.ui.label}
              </p>
              <p>{myRole.ui.description}</p>
            </div>
          )}

          {capabilityRegions.aliveAction && (
            <div className="card">
              <label htmlFor="target">対象プレイヤー</label>
              <select id="target" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                <option value="">選択...</option>
                {players
                  .filter((p) => p.isAlive && p.id !== uid)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName}
                    </option>
                  ))}
              </select>
              {room.phase === 'night' && (
                <button type="button" disabled={!targetId} onClick={submitNight}>
                  夜の行動を提出
                </button>
              )}
              {room.phase === 'vote' && (
                <button type="button" disabled={!targetId} onClick={submitVote}>
                  投票する
                </button>
              )}
            </div>
          )}

          {capabilityRegions.host && (
            <div className="card">
              <button
                type="button"
                disabled={busy || hostAssignmentsMissing}
                onClick={hostAdvancePhase}
              >
                {room.phase === 'night'
                  ? '夜を明かす'
                  : room.phase === 'day'
                    ? '投票へ'
                    : '投票を締める'}
              </button>
            </div>
          )}
        </>
      )}

      {screenProjection.screen === 'results' && room && (
        <div className="card">
          <p className="phase">終了</p>
          <p>
            勝者:{' '}
            {rulePack.factions.find((f) => f.id === room.winner?.factionId)?.label ?? '—'}
          </p>
          <button type="button" className="secondary" onClick={leaveRoom}>
            トップへ戻る
          </button>
        </div>
      )}
    </div>
  );
}