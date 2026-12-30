import type { GameEvent } from '@utsukemono/core';
import type { RulePack } from '@utsukemono/core';
import {
  deriveSurvivorSubmissionRows,
  formatDivineReveal,
  formatGameEvents,
  formatMyRoleCard,
  formatPhaseHeading,
  type CopyContext,
} from '../copy/index.js';
import type { LayoutZones } from '../presentation/types.js';
import type { PlayerRow } from '../gameHost.js';
import type {
  CapabilityRegions,
  DivineReveal,
  RoomSnapshot,
  ScreenId,
} from '../presentation/types.js';
import { PlayerRoster } from './PlayerRoster.js';

type MatchScreen = Extract<ScreenId, 'match/night' | 'match/day' | 'match/vote'>;

type Props = {
  layoutZones: LayoutZones;
  screen: MatchScreen;
  room: RoomSnapshot;
  players: PlayerRow[];
  rulePack: RulePack;
  uid: string | null;
  myRoleId: string | null;
  capabilityRegions: CapabilityRegions;
  divineLatest: DivineReveal | null;
  recentEvents: { id: string; payload: { events?: GameEvent[] } }[];
  copyContext: CopyContext;
  targetId: string;
  busy: boolean;
  hostAdvanceDisabled: boolean;
  onTargetIdChange: (value: string) => void;
  onSubmitNight: () => void;
  onSubmitVote: () => void;
  onHostAdvance: () => void;
};

function hostAdvanceLabel(phase: RoomSnapshot['phase']): string {
  if (phase === 'night') return '夜を明かす';
  if (phase === 'day') return '投票へ';
  return '投票を締める';
}

export function MatchView(props: Props) {
  const {
    layoutZones,
    screen,
    room,
    players,
    capabilityRegions,
    divineLatest,
    recentEvents,
    copyContext,
    myRoleId,
    rulePack,
    uid,
    targetId,
    busy,
    hostAdvanceDisabled,
  } = props;

  const submissionRows = deriveSurvivorSubmissionRows(room, players);
  const resolutionLines = formatGameEvents(recentEvents.at(-1)?.payload.events, copyContext);
  const myRoleCard = myRoleId ? formatMyRoleCard(rulePack, myRoleId) : null;
  const aliveTargets = players.filter((p) => p.isAlive && p.id !== uid);
  const showPrivatePanel =
    Boolean(layoutZones['layout:match-lr']) &&
    ((capabilityRegions.roleDivine && Boolean(divineLatest)) || resolutionLines.length > 0);

  return (
    <div
      className={`match-dashboard${showPrivatePanel ? '' : ' match-dashboard--two'}`}
      data-screen={screen}
    >
      {layoutZones['layout:match-ul'] && (
        <aside className="layout-zone layout-match-ul" data-layout-zone="layout:match-ul">
          {myRoleCard && (
            <div className="card cap-region-role-self">
              <p className="phase">あなたの役職</p>
              <p className="role-self-label">{myRoleCard.label}</p>
              <p>{myRoleCard.description}</p>
            </div>
          )}
          <div className="card">
            <p className="phase">プレイヤー</p>
            <PlayerRoster players={players} />
            <p className="phase match-role-deck-title">役職構成</p>
            <div className="role-grid role-deck compact">
              {rulePack.roles.map((r) => (
                <div
                  key={r.id}
                  className={`role-item faction-${r.factionId}`}
                  data-faction={r.factionId}
                >
                  <strong>{r.ui.label}</strong>
                </div>
              ))}
            </div>
          </div>
        </aside>
      )}

      {layoutZones['layout:match-stage'] && (
        <section className="layout-zone layout-match-stage" data-layout-zone="layout:match-stage">
          <div className="card match-phase-card">
            <p className="phase">{formatPhaseHeading(room)}</p>
          </div>

          {submissionRows.length > 0 && (
            <div className="card">
              <strong>提出状況（生存者）</strong>
              <ul className="players">
                {submissionRows.map((row) => (
                  <li key={row.playerId}>
                    <span className="swatch" style={{ background: row.color }} />
                    {row.displayName}: {row.statusLabel}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {resolutionLines.length > 0 && (
            <div className="card">
              <strong>直近の結果</strong>
              {resolutionLines.map((line) => (
                <p key={line.key}>{line.text}</p>
              ))}
            </div>
          )}

          {capabilityRegions.aliveAction && (
            <div className="card cap-region-alive-action">
              <label htmlFor="target">対象プレイヤー</label>
              <select
                id="target"
                value={targetId}
                onChange={(e) => props.onTargetIdChange(e.target.value)}
              >
                <option value="">選択...</option>
                {aliveTargets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName}
                  </option>
                ))}
              </select>
              {room.phase === 'night' && (
                <button type="button" disabled={!targetId} onClick={props.onSubmitNight}>
                  夜の行動を提出
                </button>
              )}
              {room.phase === 'vote' && (
                <button type="button" disabled={!targetId} onClick={props.onSubmitVote}>
                  投票する
                </button>
              )}
            </div>
          )}

          <div className="card cap-region-host">
            <button
              type="button"
              disabled={busy || hostAdvanceDisabled}
              onClick={props.onHostAdvance}
            >
              {hostAdvanceLabel(room.phase)}
            </button>
          </div>
        </section>
      )}

      {showPrivatePanel && (
        <aside className="layout-zone layout-match-lr" data-layout-zone="layout:match-lr">
          <div className="card private-panel">
            <p className="phase">メモ（あなたのみ）</p>
            {capabilityRegions.roleDivine && divineLatest && (
              <div className="cap-region-divine">
                <strong>占い結果</strong>
                <p>{formatDivineReveal(divineLatest, copyContext)}</p>
              </div>
            )}
            {resolutionLines.length > 0 && (
              <div className="private-log">
                <strong>記録</strong>
                {resolutionLines.map((line) => (
                  <p key={`lr-${line.key}`}>{line.text}</p>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}