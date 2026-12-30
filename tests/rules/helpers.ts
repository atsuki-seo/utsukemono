import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { doc, setDoc, updateDoc, getDoc } from 'firebase/firestore';

const rulesPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../firestore.rules',
);

let env: RulesTestEnvironment | null = null;

export async function getEnv(): Promise<RulesTestEnvironment> {
  if (!env) {
    env = await initializeTestEnvironment({
      projectId: 'utsukemono-rules-test',
      firestore: {
        rules: readFileSync(rulesPath, 'utf8'),
      },
    });
  }
  return env;
}

export async function resetEnv(): Promise<void> {
  const e = await getEnv();
  await e.clearFirestore();
}

export function authedDb(e: RulesTestEnvironment, uid: string) {
  return e.authenticatedContext(uid).firestore();
}

export async function seedRoom(
  e: RulesTestEnvironment,
  roomId: string,
  hostId: string,
  overrides: Record<string, unknown> = {},
) {
  await e.withSecurityRulesDisabled(async (ctx) => {
    const admin = ctx.firestore();
    await setDoc(doc(admin, 'rooms', roomId), {
      status: 'waiting',
      phase: null,
      day: 0,
      settings: {
        seerActsOnFirstNight: true,
        tieVotePolicy: 'noExecutionOnTie',
        phaseDurationsSeconds: { night: 30, day: 60, vote: 30 },
        roleCounts: { villager: 2, werewolf: 1, seer: 1, bodyguard: 1 },
      },
      publicState: {},
      meta: { rulePackId: 'RulePack-JP-Standard', hostPlayerId: hostId },
      progress: { version: 0 },
      ...overrides,
    });
    await setDoc(doc(admin, 'rooms', roomId, 'players', hostId), {
      displayName: 'ホスト',
      color: '#e85d4c',
      isAlive: true,
    });
  });
}

export async function seedPlayer(
  e: RulesTestEnvironment,
  roomId: string,
  playerId: string,
  overrides: Record<string, unknown> = {},
) {
  await e.withSecurityRulesDisabled(async (ctx) => {
    const admin = ctx.firestore();
    await setDoc(doc(admin, 'rooms', roomId, 'players', playerId), {
      displayName: playerId,
      color: '#4cae8f',
      isAlive: true,
      ...overrides,
    });
  });
}

export { assertFails, assertSucceeds, getDoc, updateDoc, doc, setDoc };