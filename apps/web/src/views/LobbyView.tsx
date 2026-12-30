import {
  defaultRoleCounts,
  roleCountsTotal,
  type PhaseDurationsSeconds,
  type RoleCounts,
  type RulePack,
} from '@utsukemono/core';
import type { LayoutZones, RoomSnapshot } from '../presentation/types.js';
import type { PlayerRow } from '../gameHost.js';
import { NumberStepper } from './NumberStepper.js';
import { PlayerRoster } from './PlayerRoster.js';

type Props = {
  layoutZones: LayoutZones;
  room: RoomSnapshot;
  players: PlayerRow[];
  rulePack: RulePack;
  onUpdateTiePolicy: (policy: 'noExecutionOnTie' | 'randomAmongTied') => void;
  onUpdatePhaseDurations: (durations: PhaseDurationsSeconds) => void;
  onUpdateSeerFirstNight: (enabled: boolean) => void;
  onUpdateRoleCounts: (counts: RoleCounts) => void;
};

export function LobbyView(props: Props) {
  const { room, players, rulePack, layoutZones } = props;
  const roleCounts = room.settings.roleCounts ?? defaultRoleCounts(players.length);
  const roleTotal = roleCountsTotal(roleCounts);

  return (
    <div className="lobby-layout">
      {layoutZones['layout:lobby-aside'] && (
        <aside className="card layout-zone layout-lobby-aside" data-layout-zone="layout:lobby-aside">
          <p className="phase">参加者</p>
          <p>{players.length} 人</p>
          <PlayerRoster players={players} showDeathMarker={false} />
        </aside>
      )}
      {layoutZones['layout:lobby-main'] && (
        <main className="card layout-zone layout-lobby-main" data-layout-zone="layout:lobby-main">
          <p className="phase">役職一覧</p>
          <p className="lobby-role-total">
            合計 {roleTotal} / {players.length} 人
          </p>
          <div className="lobby-role-list">
            {rulePack.roles.map((r) => {
              const countId = r.id as keyof RoleCounts;
              return (
                <div
                  key={r.id}
                  className={`role-item faction-${r.factionId}`}
                  data-faction={r.factionId}
                >
                  <div className="lobby-role-head">
                    <strong>{r.ui.label}</strong>
                    <NumberStepper
                      id={`role-count-${r.id}`}
                      label={`${r.ui.label}の人数`}
                      value={roleCounts[countId] ?? 0}
                      min={0}
                      max={30}
                      step={1}
                      onChange={(next) =>
                        props.onUpdateRoleCounts({
                          ...roleCounts,
                          [countId]: next,
                        })
                      }
                    />
                  </div>
                  <span>{r.ui.description}</span>
                </div>
              );
            })}
          </div>
        </main>
      )}
      {layoutZones['layout:lobby-rules'] && (
        <section className="card layout-zone layout-lobby-rules" data-layout-zone="layout:lobby-rules">
          <p className="phase">ルール</p>
          <p className="phase">フェーズ制限時間（秒）</p>
          <div className="lobby-duration-grid">
            {(['night', 'day', 'vote'] as const).map((key) => (
              <div key={key} className="lobby-duration-item">
                <span>{key === 'night' ? '夜' : key === 'day' ? '昼' : '投票'}</span>
                <NumberStepper
                  id={`dur-${key}`}
                  label={`${key === 'night' ? '夜' : key === 'day' ? '昼' : '投票'}の制限時間`}
                  value={room.settings.phaseDurationsSeconds[key]}
                  min={15}
                  max={600}
                  step={15}
                  onChange={(next) =>
                    props.onUpdatePhaseDurations({
                      ...room.settings.phaseDurationsSeconds,
                      [key]: next,
                    })
                  }
                />
              </div>
            ))}
          </div>
          <p className="phase">初夜の占い</p>
          <select
            id="seer-night"
            value={room.settings.seerActsOnFirstNight ? 'yes' : 'no'}
            onChange={(e) => props.onUpdateSeerFirstNight(e.target.value === 'yes')}
          >
            <option value="yes">占える</option>
            <option value="no">占えない</option>
          </select>
          <p className="phase">同票時の処刑</p>
          <select
            id="tie"
            value={room.settings.tieVotePolicy}
            onChange={(e) =>
              props.onUpdateTiePolicy(
                e.target.value as 'noExecutionOnTie' | 'randomAmongTied',
              )
            }
          >
            <option value="noExecutionOnTie">同票なら処刑なし</option>
            <option value="randomAmongTied">同票からランダム</option>
          </select>
        </section>
      )}
    </div>
  );
}
