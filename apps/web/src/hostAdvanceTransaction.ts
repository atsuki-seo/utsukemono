import {
  doc,
  type Firestore,
  runTransaction,
  serverTimestamp,
  type Transaction,
} from 'firebase/firestore';
import {
  extractDivineReveals,
  redactEventsForPublic,
  type RulePack,
} from '@utsukemono/core';
import { chainHash } from './eventHash.js';
import {
  hostAdvance,
  stateFromRoom,
  type PlayerRow,
} from './gameHost.js';

type RoomDoc = {
  status: string;
  phase: string | null;
  day: number;
  settings: RulePack['defaultSettings'];
  publicState: Record<string, unknown>;
  progress?: { version: number };
  winner?: { factionId: string; predicateId: string } | null;
};

function playerRef(db: Firestore, roomId: string, playerId: string) {
  return doc(db, 'rooms', roomId, 'players', playerId);
}

function applyPlayerResets(
  txn: Transaction,
  db: Firestore,
  roomId: string,
  rows: PlayerRow[],
  nextAlive: Map<string, boolean>,
) {
  for (const row of rows) {
    const alive = nextAlive.get(row.id) ?? row.isAlive;
    const ref = playerRef(db, roomId, row.id);
    if (alive !== row.isAlive) {
      txn.update(ref, {
        isAlive: alive,
        nightAction: null,
        voteTarget: null,
      });
    } else {
      txn.update(ref, { nightAction: null, voteTarget: null });
    }
  }
}

export async function commitHostAdvance(params: {
  db: Firestore;
  roomId: string;
  hostUid: string;
  rulePack: RulePack;
  assignments: { playerId: string; roleId: string }[];
  playerIds: string[];
}) {
  const { db, roomId, hostUid, rulePack, assignments, playerIds } = params;
  const roomRef = doc(db, 'rooms', roomId);

  await runTransaction(db, async (txn) => {
    const roomSnap = await txn.get(roomRef);
    if (!roomSnap.exists()) throw new Error('部屋がありません');
    const room = roomSnap.data() as RoomDoc;
    const version = room.progress?.version ?? 0;

    const rows: PlayerRow[] = [];
    for (const id of playerIds) {
      const snap = await txn.get(playerRef(db, roomId, id));
      if (!snap.exists()) continue;
      rows.push({ id: snap.id, ...(snap.data() as Omit<PlayerRow, 'id'>) });
    }

    const current = stateFromRoom(rulePack, room, rows, assignments);
    const { state: next, events } = hostAdvance(current, rulePack, rows, assignments);
    const publicEvents = redactEventsForPublic(events);

    const nextAlive = new Map(next.players.map((p) => [p.id, p.isAlive]));
    applyPlayerResets(txn, db, roomId, rows, nextAlive);

    for (const { seerId, reveal } of extractDivineReveals(current.day, events)) {
      txn.set(
        doc(db, 'rooms', roomId, 'players', seerId, 'secrets', 'divine'),
        { latest: reveal, updatedAt: serverTimestamp() },
        { merge: true },
      );
    }

    const eventId = `e${version + 1}`;
    const prevHash =
      version === 0
        ? 'genesis'
        : (room.publicState.lastEventHash as string | undefined) ?? 'genesis';
    const payload = {
      events: publicEvents,
      phase: next.phase,
      day: next.day,
      status: next.status,
    };
    const hash = await chainHash(prevHash, payload);

    txn.set(doc(db, 'rooms', roomId, 'events', eventId), {
      type: 'host_advance',
      payload,
      prevHash,
      hash,
      actorId: hostUid,
    });

    txn.update(roomRef, {
      phase: next.phase,
      day: next.day,
      status: next.status,
      winner: next.winner,
      'publicState.lastEventHash': hash,
      'publicState.lastProtectedTargetId': next.lastProtectedTargetId,
      'progress.version': version + 1,
    });
  });
}