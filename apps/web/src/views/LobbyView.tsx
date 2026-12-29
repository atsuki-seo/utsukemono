import type { RulePack } from '@utsukemono/core';
import type { LayoutZones, RoomSnapshot } from '../presentation/types.js';
import type { PlayerRow } from '../gameHost.js';
import { HOST_TAB_HINT_MSG } from './constants.js';
import { PlayerRoster } from './PlayerRoster.js';

type Props = {
  layoutZones: LayoutZones;
  room: RoomSnapshot;
  players: PlayerRow[];
  rulePack: RulePack;
  host: boolean;
  busy: boolean;
  onUpdateTiePolicy: (policy: 'noExecutionOnTie' | 'randomAmongTied') => void;
  onStartGame: () => void;
};

export function LobbyView(props: Props) {
  const { room, players, rulePack, host, busy, layoutZones } = props;
  return (
    <div className="lobby-layout">
      {layoutZones['layout:lobby-host-hint'] && (
        <p className="host-hint layout-zone layout-full" data-layout-zone="layout:lobby-host-hint">
          {HOST_TAB_HINT_MSG}
        </p>
      )}
      {layoutZones['layout:lobby-aside'] && (
        <aside className="card layout-zone layout-lobby-aside" data-layout-zone="layout:lobby-aside">
          <p className="phase">参加者</p>
          <p>{players.length} 人</p>
          <PlayerRoster players={players} showDeathMarker={false} />
        </aside>
      )}
      {layoutZones['layout:lobby-main'] && (
        <main className="layout-zone layout-lobby-main" data-layout-zone="layout:lobby-main">
          <div className="card">
            <p className="phase">待機中</p>
            {host && (
              <>
                <label htmlFor="tie">同票時の処刑</label>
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
                <button
                  type="button"
                  className="cap-region-host"
                  disabled={busy || players.length < 2}
                  onClick={props.onStartGame}
                >
                  ゲーム開始（配役）
                </button>
              </>
            )}
            {!host && <p>ホストの開始を待っています。</p>}
          </div>
          <div className="card">
            <p>役職一覧（{rulePack.name}）</p>
            <div className="role-grid role-deck">
              {rulePack.roles.map((r) => (
                <div
                  key={r.id}
                  className={`role-item faction-${r.factionId}`}
                  data-faction={r.factionId}
                >
                  <strong>{r.ui.label}</strong>
                  <span>{r.ui.description}</span>
                </div>
              ))}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}