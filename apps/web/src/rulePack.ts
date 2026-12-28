import { rulePackJpStandard, type RulePack } from '@utsukemono/core';

const packs: Record<string, RulePack> = {
  [rulePackJpStandard.id]: rulePackJpStandard,
};

export function getRulePack(id: string): RulePack {
  const pack = packs[id];
  if (!pack) throw new Error(`不明なルールパック: ${id}`);
  return pack;
}

export const defaultRulePack = rulePackJpStandard;