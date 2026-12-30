import type { PhaseId, RulePackSettings } from '@utsukemono/core';
import { phaseDurationSeconds } from '@utsukemono/core';
import type { Timestamp } from 'firebase/firestore';

export type PhaseClockSnapshot = {
  phase: PhaseId | null;
  settings: RulePackSettings;
  phaseStartedAt?: Timestamp;
};

export function phaseEndMillis(clock: PhaseClockSnapshot, nowMs: number): number | null {
  if (!clock.phase || !clock.phaseStartedAt) return null;
  const durationMs = phaseDurationSeconds(clock.settings, clock.phase) * 1000;
  const startMs = clock.phaseStartedAt.toMillis();
  if (!Number.isFinite(startMs)) return null;
  return startMs + durationMs;
}

export function remainingPhaseMs(clock: PhaseClockSnapshot, nowMs: number): number | null {
  const endMs = phaseEndMillis(clock, nowMs);
  if (endMs === null) return null;
  return Math.max(0, endMs - nowMs);
}

export function formatRemainingSeconds(remainingMs: number | null): string {
  if (remainingMs === null) return '—';
  const sec = Math.ceil(remainingMs / 1000);
  return `${sec}秒`;
}

export function progressFraction(clock: PhaseClockSnapshot, nowMs: number): number | null {
  if (!clock.phase || !clock.phaseStartedAt) return null;
  const totalMs = phaseDurationSeconds(clock.settings, clock.phase) * 1000;
  if (totalMs <= 0) return null;
  const remaining = remainingPhaseMs(clock, nowMs);
  if (remaining === null) return null;
  return Math.min(1, Math.max(0, remaining / totalMs));
}

const STALL_GRACE_MS = 2500;

export function isProgressStalled(
  clock: PhaseClockSnapshot & { status: string },
  nowMs: number,
  graceMs: number = STALL_GRACE_MS,
): boolean {
  if (clock.status !== 'playing' || !clock.phase) return false;
  const endMs = phaseEndMillis(clock, nowMs);
  if (endMs === null) return false;
  return nowMs > endMs + graceMs;
}