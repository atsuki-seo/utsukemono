import type { GameState, PlayerId, RulePack } from '../types.js';
import { findPlayer } from './state.js';

export type VoteTallyResult = {
  eliminatedId: PlayerId | null;
  tallies: Record<PlayerId, number>;
  tiedPlayerIds: PlayerId[];
};

function tallyVotes(state: GameState): Record<PlayerId, number> {
  const counts: Record<PlayerId, number> = {};
  for (const v of state.votes) {
    if (!v.targetId) continue;
    const voter = findPlayer(state, v.voterId);
    const target = findPlayer(state, v.targetId);
    if (!voter?.isAlive || !target?.isAlive) continue;
    counts[v.targetId] = (counts[v.targetId] ?? 0) + 1;
  }
  return counts;
}

export function resolveVotePhase(
  state: GameState,
  rulePack: RulePack,
  rng: () => number = Math.random,
): VoteTallyResult {
  const tallies = tallyVotes(state);
  const values = Object.values(tallies);
  if (values.length === 0) {
    return { eliminatedId: null, tallies, tiedPlayerIds: [] };
  }
  const max = Math.max(...values);
  const topIds = Object.keys(tallies).filter((id) => tallies[id] === max);

  let eliminatedId: PlayerId | null = null;
  const policy = state.settings.tieVotePolicy;

  if (topIds.length === 1) {
    eliminatedId = topIds[0]!;
  } else if (policy === 'noExecutionOnTie') {
    eliminatedId = null;
  } else if (policy === 'randomAmongTied') {
    eliminatedId = topIds[Math.floor(rng() * topIds.length)]!;
  } else {
    eliminatedId = null;
  }

  return {
    eliminatedId,
    tallies,
    tiedPlayerIds: topIds.length > 1 ? topIds : [],
  };
}

export function setVote(
  state: GameState,
  voterId: PlayerId,
  targetId: PlayerId,
): GameState {
  if (state.phase !== 'vote') {
    throw new Error('投票フェーズではありません');
  }
  const voter = findPlayer(state, voterId);
  if (!voter?.isAlive) throw new Error('死者は投票できません');
  if (voterId === targetId) throw new Error('自分には投票できません');
  const target = findPlayer(state, targetId);
  if (!target?.isAlive) throw new Error('死者には投票できません');

  return {
    ...state,
    votes: state.votes.map((v) =>
      v.voterId === voterId ? { ...v, targetId, locked: false } : v,
    ),
  };
}

export function lockVotes(state: GameState): GameState {
  return {
    ...state,
    votes: state.votes.map((v) => ({ ...v, locked: true })),
  };
}