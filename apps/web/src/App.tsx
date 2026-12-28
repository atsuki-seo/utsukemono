import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { decryptRole } from '@utsukemono/core';
import { auth, db, ensureAuth } from './firebase.js';
import { chainHash } from './eventHash.js';
import { defaultRulePack, getRulePack } from './rulePack.js';
import {
  buildStartPayload,
  hostAdvance,
  shuffleAssignments,
  stateFromRoom,
  type PlayerRow,
} from './gameHost.js';

const COLORS = ['#e85d4c', '#4cae8f', '#5b8def', '#e8b84a', '#b06ad4', '#6ad4b0'];

type RoomDoc = {
  status: string;
  phase: string | null;
  day: number;
  settings: typeof defaultRulePack.defaultSettings;
  publicState: Record<string, unknown>;
  meta: { rulePackId: string; hostPlayerId: string };
  progress?: { version: number };
};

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
  const [room, setRoom] = useState<RoomDoc | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [myRoleId, setMyRoleId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);

  const rulePack = useMemo(
    () => getRulePack(room?.meta.rulePackId ?? defaultRulePack.id),
    [room?.meta.rulePackId],
  );

  const isHost = uid !== null && room?.meta.hostPlayerId === uid;

  useEffect(() => {
    ensureAuth().then(setUid);
  }, []);

  useEffect(() => {
    if (!joinedRoomId) return;
    const unsubRoom = onSnapshot(doc(db, 'rooms', joinedRoomId), (snap) => {
      setRoom(snap.exists() ? (snap.data() as RoomDoc) : null);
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
    } catch (e) {
      setError(e instanceof Error ? e.message : '入室に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [color, displayName, roomId]);

  const startGame = useCallback(async () => {
    if (!joinedRoomId || !isHost || players.length < 2) return;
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
        `utsukemono:assignments:${joinedRoomId}`,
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
  }, [isHost, joinedRoomId, players, uid]);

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

  const hostAdvancePhase = useCallback(async () => {
    if (!joinedRoomId || !isHost || !room) return;
    setBusy(true);
    try {
      const rawAssign = sessionStorage.getItem(`utsukemono:assignments:${joinedRoomId}`);
      if (!rawAssign) throw new Error('ホスト用配役がありません（開始した端末で操作してください）');
      const assignments = JSON.parse(rawAssign) as {
        playerId: string;
        roleId: string;
      }[];
      const version = room.progress?.version ?? 0;
      const current = stateFromRoom(rulePack, room, players, assignments);
      const { state: next, events } = hostAdvance(
        current,
        rulePack,
        players,
        assignments,
      );
      for (const row of players) {
        const alive = next.players.find((p) => p.id === row.id)?.isAlive ?? row.isAlive;
        if (alive !== row.isAlive) {
          await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', row.id), {
            isAlive: alive,
            nightAction: null,
            voteTarget: null,
          });
        } else {
          await updateDoc(doc(db, 'rooms', joinedRoomId, 'players', row.id), {
            nightAction: null,
            voteTarget: null,
          });
        }
      }
      const eventId = `e${version + 1}`;
      const prevHash =
        version === 0 ? 'genesis' : (room.publicState.lastEventHash as string) ?? 'genesis';
      const payload = { events, phase: next.phase, day: next.day, status: next.status };
      const hash = await chainHash(prevHash, payload);
      await setDoc(doc(db, 'rooms', joinedRoomId, 'events', eventId), {
        type: 'host_advance',
        payload,
        prevHash,
        hash,
        actorId: uid,
      });
      await updateDoc(doc(db, 'rooms', joinedRoomId), {
        phase: next.phase,
        day: next.day,
        status: next.status,
        winner: next.winner,
        'publicState.lastEventHash': hash,
        'progress.version': version + 1,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : '進行に失敗しました');
    } finally {
      setBusy(false);
    }
  }, [isHost, joinedRoomId, players, room, rulePack, uid]);

  if (!joinedRoomId) {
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

  return (
    <div className="app">
      <h1 className="brand">Utsukemono</h1>
      <p className="tagline">
        部屋 {joinedRoomId} · {auth.currentUser?.uid?.slice(0, 6)}
      </p>
      {error && <p className="error">{error}</p>}

      {room?.status === 'waiting' && (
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
            {isHost && (
              <button type="button" disabled={busy || players.length < 2} onClick={startGame}>
                ゲーム開始（配役）
              </button>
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

      {room?.status === 'playing' && (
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

          {myRole && (
            <div className="card">
              <strong>あなたの役職</strong>
              <p style={{ color: 'var(--accent-soft)', fontSize: '1.2rem' }}>
                {myRole.ui.label}
              </p>
              <p>{myRole.ui.description}</p>
            </div>
          )}

          {(room.phase === 'night' || room.phase === 'vote') && (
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

          {isHost && (
            <div className="card">
              <button type="button" disabled={busy} onClick={hostAdvancePhase}>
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

      {room?.status === 'finished' && (
        <div className="card">
          <p className="phase">終了</p>
          <p>
            勝者:{' '}
            {rulePack.factions.find((f) => f.id === (room as RoomDoc & { winner?: { factionId: string } }).winner?.factionId)?.label ?? '—'}
          </p>
        </div>
      )}
    </div>
  );
}