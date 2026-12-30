import type { GameEvent } from '@utsukemono/core';
import { getRoleById, type RulePack } from '@utsukemono/core';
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
import { PlayerPickList } from './PlayerPickList.js';
import { PlayerRoster } from './PlayerRoster.js';
import { PhaseClock } from './PhaseClock.js';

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
  onTargetIdChange: (value: string) => void;
  onSubmitNight: () => void;
  onSkipNight: () => void;
  onSubmitVote: () => void;
};

function nightActionVerb(rulePack: RulePack, roleId: string | null): string {
  const kind = roleId ? getRoleById(rulePack, roleId)?.nightActionKind : undefined;
  if (kind === 'kill') return '襲撃する';
  if (kind === 'divine') return '占う';
  if (kind === 'protect') return '護衛する';
  return '夜の行動を提出';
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
  } = props;

  const submissionRows = deriveSurvivorSubmissionRows(room, players);
  const resolutionLines = formatGameEvents(recentEvents.at(-1)?.payload.events, copyContext);
  const myRoleCard = myRoleId ? formatMyRoleCard(rulePack, myRoleId) : null;
  const aliveTargets = players.filter((p) => p.isAlive && p.id !== uid);
  const showPrivatePanel =
    Boolean(layoutZones['layout:match-lr']) &&
    ((capabilityRegions.roleDivine && Boolean(divineLatest)) || resolutionLines.length > 0);
  const showNightPanel = room.phase === 'night';
  const canNightAct = showNightPanel && capabilityRegions.aliveAction;
  const showVotePanel = room.phase === 'vote' && capabilityRegions.aliveAction;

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
            <PhaseClock
              status={room.status}
              phase={room.phase as 'night' | 'day' | 'vote' | null}
              settings={room.settings}
              phaseStartedAt={room.progress?.phaseStartedAt}
            />
          </div>

          {submissionRows.length > 0 && (
            <div className="card">
              <strong>{room.phase === 'night' ? '提出状況' : '提出状況（生存者）'}</strong>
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
              <p className="phase">この夜のできごと</p>
              {resolutionLines.map((line) => (
                <p key={line.key}>{line.text}</p>
              ))}
            </div>
          )}

          {showNightPanel && (
            <div className="card cap-region-alive-action">
              {canNightAct && (
                <>
                  <p className="phase">対象プレイヤー</p>
                  <PlayerPickList
                    players={aliveTargets}
                    value={targetId}
                    onChange={props.onTargetIdChange}
                  />
                  <button
                    type="button"
                    disabled={!targetId || busy}
                    onClick={props.onSubmitNight}
                  >
                    {nightActionVerb(rulePack, myRoleId)}
                  </button>
                </>
              )}
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={props.onSkipNight}
              >
                夜に行動しない
              </button>
            </div>
          )}

          {showVotePanel && (
            <div className="card cap-region-alive-action">
              <p className="phase">対象プレイヤー</p>
              <PlayerPickList
                players={aliveTargets}
                value={targetId}
                onChange={props.onTargetIdChange}
              />
              <button type="button" disabled={!targetId || busy} onClick={props.onSubmitVote}>
                投票する
              </button>
            </div>
          )}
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
