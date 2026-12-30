import { useEffect, useState } from 'react';
import type { PhaseId, RulePackSettings } from '@utsukemono/core';
import type { Timestamp } from 'firebase/firestore';
import {
  formatRemainingSeconds,
  isProgressStalled,
  progressFraction,
  remainingPhaseMs,
  type PhaseClockSnapshot,
} from '../phaseClock.js';

type Props = {
  status: string;
  phase: PhaseId | null;
  settings: RulePackSettings;
  phaseStartedAt?: Timestamp;
};

export function PhaseClock(props: Props) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const clock: PhaseClockSnapshot = {
    phase: props.phase,
    settings: props.settings,
    phaseStartedAt: props.phaseStartedAt,
  };
  const remaining = remainingPhaseMs(clock, nowMs);
  const fraction = progressFraction(clock, nowMs);
  const stalled = isProgressStalled(
    { status: props.status, phase: props.phase, settings: props.settings, phaseStartedAt: props.phaseStartedAt },
    nowMs,
  );

  return (
    <div className="phase-clock" data-stalled={stalled ? 'true' : undefined}>
      <p className="phase-clock-remaining">
        残り {formatRemainingSeconds(remaining)}
        {props.phaseStartedAt === undefined && props.phase && (
          <span className="phase-clock-pending">（同期中…）</span>
        )}
      </p>
      <div className="phase-clock-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100}>
        <MotionBar fraction={fraction} />
      </div>
      {stalled && (
        <p className="phase-clock-stall">
          ゲーム進行が停止しています。開始した端末をオンラインに戻すか、部屋を作り直してください。
        </p>
      )}
    </div>
  );
}

function MotionBar({ fraction }: { fraction: number | null }) {
  const width =
    fraction === null ? '0%' : `${Math.round(fraction * 100)}%`;
  return <div className="phase-clock-bar-fill" style={{ width }} />;
}