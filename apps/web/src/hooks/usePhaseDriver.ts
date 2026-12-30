import { useEffect, useRef } from 'react';
import type { Firestore } from 'firebase/firestore';
import {
  isNightPhaseComplete,
  isVotePhaseComplete,
  type RulePack,
} from '@utsukemono/core';
import { commitHostAdvance, HostAdvanceConflictError } from '../hostAdvanceTransaction.js';
import {
  stateFromRoom,
  type PlayerRow,
} from '../gameHost.js';
import { phaseEndMillis, type PhaseClockSnapshot } from '../phaseClock.js';
import type { RoomSnapshot } from '../presentation/types.js';

export function usePhaseDriver(params: {
  db: Firestore;
  enabled: boolean;
  roomId: string | null;
  hostUid: string | null;
  room: RoomSnapshot | null;
  players: PlayerRow[];
  rulePack: RulePack;
  assignments: { playerId: string; roleId: string }[] | null;
  setDriverError: (msg: string | null) => void;
}): void {
  const {
    db,
    enabled,
    roomId,
    hostUid,
    room,
    players,
    rulePack,
    assignments,
    setDriverError,
  } = params;
  const advancingRef = useRef(false);
  const lastVersionRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || !roomId || !hostUid || !room || room.status !== 'playing' || !assignments) {
      return;
    }
    if (room.phase !== 'night' && room.phase !== 'day' && room.phase !== 'vote') {
      return;
    }

    const version = room.progress?.version ?? 0;
    if (lastVersionRef.current !== version) {
      lastVersionRef.current = version;
      advancingRef.current = false;
    }

    const clock: PhaseClockSnapshot = {
      phase: room.phase as PhaseClockSnapshot['phase'],
      settings: room.settings,
      phaseStartedAt: room.progress?.phaseStartedAt,
    };

    const tryAdvance = async () => {
      if (advancingRef.current) return;
      advancingRef.current = true;
      setDriverError(null);
      try {
        await commitHostAdvance({
          db,
          roomId,
          hostUid,
          rulePack,
          assignments,
          playerIds: players.map((p) => p.id),
          expectedVersion: version,
        });
      } catch (e) {
        if (!(e instanceof HostAdvanceConflictError)) {
          const msg = e instanceof Error ? e.message : '自動進行に失敗しました';
          setDriverError(msg);
        }
        advancingRef.current = false;
      }
    };

    const state = stateFromRoom(rulePack, room, players, assignments);
    const earlyReady =
      room.phase === 'night'
        ? isNightPhaseComplete(state, rulePack)
        : room.phase === 'vote'
          ? isVotePhaseComplete(state)
          : false;

    if (earlyReady && (room.phase === 'night' || room.phase === 'vote')) {
      void tryAdvance();
      return;
    }

    const endMs = phaseEndMillis(clock, Date.now());
    if (endMs === null) return;

    const delay = Math.max(0, endMs - Date.now() + 50);
    const timer = window.setTimeout(() => {
      void tryAdvance();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    enabled,
    roomId,
    hostUid,
    room,
    players,
    rulePack,
    assignments,
    db,
    setDriverError,
  ]);

}