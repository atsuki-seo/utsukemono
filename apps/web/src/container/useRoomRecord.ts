import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import type { GameEvent } from '@utsukemono/core';
import { decryptRole, getRoleById, type RulePack } from '@utsukemono/core';
import { db } from '../firebase.js';
import { defaultRulePack } from '../rulePack.js';
import type { PlayerRow } from '../gameHost.js';
import type { DivineReveal, RoomListenState, RoomSnapshot } from '../presentation/types.js';

export type RoomRecord = {
  room: RoomSnapshot | null;
  roomListenState: RoomListenState;
  players: PlayerRow[];
  recentEvents: { id: string; payload: { events?: GameEvent[] } }[];
  myRoleId: string | null;
  divineLatest: DivineReveal | null;
  setMyRoleId: (roleId: string | null) => void;
};

export function useRoomRecord(params: {
  joinedRoomId: string | null;
  uid: string | null;
  resolveRulePack: (rulePackId: string) => RulePack;
}): RoomRecord {
  const { joinedRoomId, uid, resolveRulePack } = params;
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [roomListenState, setRoomListenState] = useState<RoomListenState>('pending');
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [recentEvents, setRecentEvents] = useState<
    { id: string; payload: { events?: GameEvent[] } }[]
  >([]);
  const [myRoleId, setMyRoleId] = useState<string | null>(null);
  const [divineLatest, setDivineLatest] = useState<DivineReveal | null>(null);

  const rulePack = useMemo(
    () => resolveRulePack(room?.meta.rulePackId ?? defaultRulePack.id),
    [resolveRulePack, room?.meta.rulePackId],
  );

  useEffect(() => {
    if (!joinedRoomId) {
      setRoomListenState('pending');
      setRoom(null);
      setPlayers([]);
      setRecentEvents([]);
      setMyRoleId(null);
      setDivineLatest(null);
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

  const myRole = myRoleId ? getRoleById(rulePack, myRoleId) : undefined;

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
      const latest = snap.data().latest as DivineReveal | undefined;
      setDivineLatest(latest ?? null);
    });
    return () => unsub();
  }, [joinedRoomId, uid, myRole?.nightActionKind]);

  return {
    room,
    roomListenState,
    players,
    recentEvents,
    myRoleId,
    divineLatest,
    setMyRoleId,
  };
}