import type { RoleCounts } from '../types.js';

export const ROLE_COUNT_IDS = ['villager', 'werewolf', 'seer', 'bodyguard'] as const;

export function defaultRoleCounts(playerCount: number): RoleCounts {
  const n = Math.max(0, Math.floor(playerCount));
  const roleIds = (['villager', 'werewolf', 'seer', 'bodyguard'] as const).slice(0, n);
  const filled = [...roleIds];
  while (filled.length < n) filled.push('villager');
  return {
    villager: filled.filter((id) => id === 'villager').length,
    werewolf: filled.filter((id) => id === 'werewolf').length,
    seer: filled.filter((id) => id === 'seer').length,
    bodyguard: filled.filter((id) => id === 'bodyguard').length,
  };
}

export function roleCountsTotal(counts: RoleCounts): number {
  return counts.villager + counts.werewolf + counts.seer + counts.bodyguard;
}

export function roleIdsFromCounts(counts: RoleCounts): string[] {
  const ids: string[] = [];
  for (const id of ROLE_COUNT_IDS) {
    for (let i = 0; i < counts[id]; i++) ids.push(id);
  }
  return ids;
}

export function reconcileRoleCounts(counts: RoleCounts, playerCount: number): RoleCounts {
  const special = counts.werewolf + counts.seer + counts.bodyguard;
  if (special > playerCount) return defaultRoleCounts(playerCount);
  return { ...counts, villager: playerCount - special };
}

export function canStartWithRoleCounts(counts: RoleCounts, playerCount: number): boolean {
  const values = [counts.villager, counts.werewolf, counts.seer, counts.bodyguard];
  if (playerCount < 2) return false;
  if (!values.every((n) => Number.isInteger(n) && n >= 0)) return false;
  if (roleCountsTotal(counts) !== playerCount) return false;
  return counts.werewolf >= 1;
}

function sameRoleCounts(a: RoleCounts, b: RoleCounts): boolean {
  return (
    a.villager === b.villager &&
    a.werewolf === b.werewolf &&
    a.seer === b.seer &&
    a.bodyguard === b.bodyguard
  );
}

/** Next lobby counts to persist, or null when the current deal already fits. */
export function nextLobbyRoleCounts(input: {
  current: RoleCounts | null | undefined;
  playerCount: number;
  previousPlayerCount: number | null;
}): RoleCounts | null {
  const playerCount = Math.max(0, Math.floor(input.playerCount));
  if (input.current == null) return defaultRoleCounts(playerCount);

  const current = input.current;
  if (input.previousPlayerCount === null) {
    if (roleCountsTotal(current) === playerCount) return null;
    const next = reconcileRoleCounts(current, playerCount);
    return sameRoleCounts(next, current) ? null : next;
  }

  if (input.previousPlayerCount === playerCount) return null;

  if (sameRoleCounts(current, defaultRoleCounts(input.previousPlayerCount))) {
    return defaultRoleCounts(playerCount);
  }

  const next = reconcileRoleCounts(current, playerCount);
  return sameRoleCounts(next, current) ? null : next;
}
