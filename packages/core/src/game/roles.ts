import type { RoleDefinition, RulePack } from '../types.js';

export function getRoleById(
  rulePack: RulePack,
  roleId: string,
): RoleDefinition | undefined {
  return rulePack.roles.find((r) => r.id === roleId);
}