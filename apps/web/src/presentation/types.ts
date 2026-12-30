import type { RulePack } from '@utsukemono/core';
import type { Timestamp } from 'firebase/firestore';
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
  progress?: { version: number; phaseStartedAt?: Timestamp };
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

/** Feign-style Host / Join path on `entry` (Session UI; not a ScreenId). */
export type EntryPath = 'pick' | 'host' | 'join';

export type LayoutZoneId =
  | 'layout:shell-header'
  | 'layout:entry-brand'
  | 'layout:entry-path'
  | 'layout:entry-profile'
  | 'layout:entry-host'
  | 'layout:entry-join'
  | 'layout:in-room-guard'
  | 'layout:lobby-aside'
  | 'layout:lobby-main'
  | 'layout:lobby-rules'
  | 'layout:lobby-host-hint'
  | 'layout:match-ul'
  | 'layout:match-ll'
  | 'layout:match-lr'
  | 'layout:match-stage'
  | 'layout:results-main';

export type LayoutZones = Record<LayoutZoneId, boolean>;

/** Where each cap:* mounts when `on` (Feign→Utsukemono layout contract). */
export const CAPABILITY_LAYOUT_SLOTS: Record<
  keyof CapabilityRegions,
  readonly LayoutZoneId[]
> = {
  host: ['layout:shell-header', 'layout:lobby-rules'],
  roleDivine: ['layout:match-lr'],
  aliveAction: ['layout:match-stage'],
};