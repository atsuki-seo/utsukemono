import type { RulePack } from '@utsukemono/core';
import { getRoleById } from '@utsukemono/core';

export function formatMyRoleCard(rulePack: RulePack, myRoleId: string) {
  const role = getRoleById(rulePack, myRoleId);
  if (!role) return null;
  return {
    label: role.ui.label,
    description: role.ui.description,
  };
}

export function formatWinnerFactionLabel(
  rulePack: RulePack,
  factionId: string | undefined,
): string {
  if (!factionId) return '—';
  return rulePack.factions.find((f) => f.id === factionId)?.label ?? '—';
}