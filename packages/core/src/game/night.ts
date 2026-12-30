import type { GameState, NightActionKind, PlayerId, RulePack } from '../types.js';
import { isWerewolfRole } from '../rulepack/rulePackJpStandard.js';
import { getRoleById } from './roles.js';
import { findPlayer, killPlayer } from './state.js';

export type NightResolution = {
  killedId: PlayerId | null;
  protectedId: PlayerId | null;
  divineResults: { seerId: PlayerId; targetId: PlayerId; isWerewolf: boolean }[];
};

export function canActAtNight(
  state: GameState,
  playerId: PlayerId,
  rulePack: RulePack,
): boolean {
  const player = findPlayer(state, playerId);
  if (!player?.isAlive) return false;
  const role = getRoleById(rulePack, player.roleId);
  if (!role?.nightActionKind) return false;
  if (
    role.nightActionKind === 'divine' &&
    state.day === 1 &&
    !state.settings.seerActsOnFirstNight
  ) {
    return false;
  }
  return true;
}

export function setNightAction(
  state: GameState,
  playerId: PlayerId,
  targetId: PlayerId,
  rulePack: RulePack,
): GameState {
  if (state.phase !== 'night') {
    throw new Error('夜フェーズではありません');
  }
  if (!canActAtNight(state, playerId, rulePack)) {
    throw new Error('この夜は行動できません');
  }
  const target = findPlayer(state, targetId);
  if (!target?.isAlive) throw new Error('死者を対象にできません');
  const role = getRoleById(rulePack, findPlayer(state, playerId)!.roleId);
  if (role?.nightActionKind === 'kill' && isWerewolfRole(rulePack, target.roleId)) {
    throw new Error('人狼は襲撃対象にできません');
  }
  if (
    role?.nightActionKind === 'protect' &&
    state.lastProtectedTargetId !== null &&
    targetId === state.lastProtectedTargetId
  ) {
    throw new Error('連続で同じ人は護衛できません');
  }

  return {
    ...state,
    nightActions: state.nightActions.map((n) =>
      n.playerId === playerId ? { ...n, targetId, skip: false, locked: false } : n,
    ),
  };
}

export function setNightSkip(state: GameState, playerId: PlayerId): GameState {
  if (state.phase !== 'night') {
    throw new Error('夜フェーズではありません');
  }
  const player = findPlayer(state, playerId);
  if (!player) throw new Error('プレイヤーが見つかりません');

  const existing = state.nightActions.some((n) => n.playerId === playerId);
  const nightActions = existing
    ? state.nightActions.map((n) =>
        n.playerId === playerId
          ? { ...n, targetId: null, skip: true, locked: false }
          : n,
      )
    : [
        ...state.nightActions,
        { playerId, targetId: null, skip: true, locked: false },
      ];

  return { ...state, nightActions };
}

export function lockNightActions(state: GameState): GameState {
  return {
    ...state,
    nightActions: state.nightActions.map((n) => ({ ...n, locked: true })),
  };
}

function pickMajorityTarget(
  state: GameState,
  kind: NightActionKind,
  rulePack: RulePack,
  rng: () => number,
): PlayerId | null {
  const votes: Record<PlayerId, number> = {};
  for (const action of state.nightActions) {
    const player = findPlayer(state, action.playerId);
    const role = player ? getRoleById(rulePack, player.roleId) : undefined;
    if (role?.nightActionKind !== kind || !action.targetId) continue;
    if (!player?.isAlive) continue;
    votes[action.targetId] = (votes[action.targetId] ?? 0) + 1;
  }
  const entries = Object.entries(votes);
  if (entries.length === 0) return null;
  const max = Math.max(...entries.map(([, c]) => c));
  const top = entries.filter(([, c]) => c === max).map(([id]) => id);
  if (top.length === 1) return top[0]!;
  return top[Math.floor(rng() * top.length)]!;
}

export function resolveNight(
  state: GameState,
  rulePack: RulePack,
  rng: () => number = Math.random,
): { state: GameState; resolution: NightResolution } {
  const protectedId = pickMajorityTarget(state, 'protect', rulePack, rng);
  const killTarget = pickMajorityTarget(state, 'kill', rulePack, rng);
  let killedId: PlayerId | null = null;
  if (killTarget && killTarget !== protectedId) {
    killedId = killTarget;
  }

  const divineResults: NightResolution['divineResults'] = [];
  for (const action of state.nightActions) {
    const player = findPlayer(state, action.playerId);
    const role = player ? getRoleById(rulePack, player.roleId) : undefined;
    if (role?.nightActionKind !== 'divine' || !action.targetId) continue;
    if (!canActAtNight(state, action.playerId, rulePack)) continue;
    const target = findPlayer(state, action.targetId);
    if (!target) continue;
    divineResults.push({
      seerId: action.playerId,
      targetId: action.targetId,
      isWerewolf: isWerewolfRole(rulePack, target.roleId),
    });
  }

  let next = state;
  if (killedId) {
    next = killPlayer(next, killedId);
  }
  next = { ...next, lastProtectedTargetId: protectedId };

  return {
    state: next,
    resolution: { killedId, protectedId, divineResults },
  };
}