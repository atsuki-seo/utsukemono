import type { RulePack } from '@utsukemono/core';
import type { PlayerRow } from '../gameHost.js';

export type ScreenId =
  | 'entry'
  | 'lobby'
  | 'match/night'
  | 'match/day'
  | 'match/vote'
  | 'results';

export type RoomListenState = 'pending' | 'ready' | 'absent';

export type DivineReveal = {
  day: number;
  targetId: string;
  isWerewolf: boolean;
};

export type RoomSnapshot = {
  status: string;
  phase: string | null;
  day: number;
  settings: RulePack['defaultSettings'];
  publicState: Record<string, unknown>;
  meta: { rulePackId: string; hostPlayerId: string };
  progress?: { version: number };
  winner?: { factionId: string; predicateId: string } | null;
};

export type PresentationInput = {
  joinedRoomId: string | null;
  uid: string | null;
  myRoleId: string | null;
  divineLatest: DivineReveal | null;
  busy: boolean;
  roomListenState: RoomListenState;
  room: RoomSnapshot | null;
  players: PlayerRow[];
};

export type GuardViolation =
  | 'G:in_room_no_room'
  | 'G:in_room_no_room_loading'
  | 'G:in_room_no_room_missing'
  | 'G:auth_pending'
  | 'G:playing_null_phase'
  | 'G:waiting_has_phase'
  | 'G:finished_has_phase';

export type ScreenProjection =
  | { screen: ScreenId; guard: 'ok' }
  | { screen: 'in_room'; guard: GuardViolation };

export type CapabilityRegions = {
  host: boolean;
  roleDivine: boolean;
  aliveAction: boolean;
};