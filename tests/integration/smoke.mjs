/**
 * Emulator スモーク: waiting → playing → 夜/投票（Rules 付き）
 */
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  signInAnonymously,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const projectId = 'demo-utsukemono';

function makeClient(name) {
  const app = initializeApp({ projectId, apiKey: 'demo' }, name);
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  return { auth, db };
}

const host = makeClient('host');
const guest = makeClient('guest');

const hostCred = await signInAnonymously(host.auth);
const hostId = hostCred.user.uid;
const guestCred = await signInAnonymously(guest.auth);
const guestId = guestCred.user.uid;

const roomId = 'SMOKE01';

await setDoc(doc(host.db, 'rooms', roomId), {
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
});
await setDoc(doc(host.db, 'rooms', roomId, 'players', hostId), {
  displayName: 'ホスト',
  color: '#e85d4c',
  isAlive: true,
});

await setDoc(doc(guest.db, 'rooms', roomId, 'players', guestId), {
  displayName: 'ゲスト',
  color: '#4cae8f',
  isAlive: true,
});

await updateDoc(doc(host.db, 'rooms', roomId), {
  status: 'playing',
  phase: 'night',
  day: 1,
  'progress.version': 1,
  'progress.phaseStartedAt': serverTimestamp(),
});

await updateDoc(doc(guest.db, 'rooms', roomId, 'players', guestId), {
  nightAction: { targetId: hostId },
});

await updateDoc(doc(host.db, 'rooms', roomId), {
  phase: 'day',
  'progress.version': 2,
  'progress.phaseStartedAt': serverTimestamp(),
});

await updateDoc(doc(host.db, 'rooms', roomId), {
  phase: 'vote',
  'progress.version': 3,
  'progress.phaseStartedAt': serverTimestamp(),
});

await updateDoc(doc(host.db, 'rooms', roomId, 'players', hostId), {
  voteTarget: guestId,
});
await updateDoc(doc(guest.db, 'rooms', roomId, 'players', guestId), {
  voteTarget: hostId,
});

await updateDoc(doc(host.db, 'rooms', roomId), {
  phase: 'night',
  day: 2,
  'progress.version': 4,
  'progress.phaseStartedAt': serverTimestamp(),
});

console.log('smoke ok: waiting→playing→night→day→vote→night');
process.exit(0);