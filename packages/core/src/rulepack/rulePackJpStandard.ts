import { defaultRoleCounts } from '../game/roleCounts.js';
import { DEFAULT_PHASE_DURATIONS_SECONDS, type RulePack } from '../types.js';

export const RULE_PACK_JP_STANDARD_ID = 'RulePack-JP-Standard';

export const rulePackJpStandard: RulePack = {
  id: RULE_PACK_JP_STANDARD_ID,
  name: 'KBN 標準（日本語）',
  factions: [
    { id: 'village', label: '村人陣営' },
    { id: 'werewolf', label: '人狼陣営' },
  ],
  roles: [
    {
      id: 'villager',
      factionId: 'village',
      activePhases: ['vote'],
      ui: {
        label: '村人',
        description:
          '特別な能力はありません。議論と投票で人狼を見つけ出しましょう。',
        shortLabel: '村',
      },
    },
    {
      id: 'werewolf',
      factionId: 'werewolf',
      activePhases: ['night', 'vote'],
      nightActionKind: 'kill',
      ui: {
        label: '人狼',
        description:
          '夜に村人を一人襲撃できます。仲間の人狼と協力し、生存数を村と同数以下にしましょう。',
        shortLabel: '狼',
      },
    },
    {
      id: 'seer',
      factionId: 'village',
      activePhases: ['night', 'vote'],
      nightActionKind: 'divine',
      ui: {
        label: '占い師',
        description:
          '夜に一人を占い、その人が人狼かどうか知ることができます。結果は自分だけが知ります。',
        shortLabel: '占',
      },
    },
    {
      id: 'bodyguard',
      factionId: 'village',
      activePhases: ['night', 'vote'],
      nightActionKind: 'protect',
      ui: {
        label: '騎士',
        description:
          '夜に一人を護衛し、その夜の人狼の襲撃から守ります。連続で同じ人は護衛できません。',
        shortLabel: '護',
      },
    },
  ],
  defaultSettings: {
    seerActsOnFirstNight: true,
    tieVotePolicy: 'noExecutionOnTie',
    phaseDurationsSeconds: { ...DEFAULT_PHASE_DURATIONS_SECONDS },
    roleCounts: defaultRoleCounts(5),
  },
  playPhaseCycle: ['night', 'day', 'vote'],
  nightResolutionOrder: ['protect', 'kill', 'divine'],
  winPredicates: [
    {
      id: 'villageEliminateWolves',
      factionId: 'village',
      description: '人狼が全滅したとき村人陣営の勝利',
    },
    {
      id: 'wolvesParity',
      factionId: 'werewolf',
      description: '生存者のうち人狼の数が村人数以上になったとき人狼陣営の勝利',
    },
  ],
};

export function getRoleFaction(
  rulePack: RulePack,
  roleId: string,
): string | undefined {
  return rulePack.roles.find((r) => r.id === roleId)?.factionId;
}

export function isWerewolfRole(rulePack: RulePack, roleId: string): boolean {
  return getRoleFaction(rulePack, roleId) === 'werewolf';
}