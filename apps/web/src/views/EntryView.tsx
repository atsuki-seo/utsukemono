import type { EntryPath, LayoutZones } from '../presentation/types.js';
import type { PlayerColor } from './constants.js';

type Props = {
  layoutZones: LayoutZones;
  entryPath: EntryPath;
  displayName: string;
  color: PlayerColor;
  roomId: string;
  busy: boolean;
  error: string | null;
  colorOptions: readonly PlayerColor[];
  onEntryPathChange: (path: EntryPath) => void;
  onDisplayNameChange: (value: string) => void;
  onColorChange: (value: PlayerColor) => void;
  onRoomIdChange: (value: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
};

export function EntryView(props: Props) {
  return (
    <div className="app app--entry">
      {props.layoutZones['layout:entry-brand'] && (
        <header className="layout-zone" data-layout-zone="layout:entry-brand">
          <h1 className="brand">Utsukemono</h1>
          <p className="tagline">部屋制人狼 — 表示名と色だけで遊ぶ</p>
        </header>
      )}
      {props.error && <p className="error">{props.error}</p>}

      {props.layoutZones['layout:entry-path'] && (
        <div className="entry-path layout-zone" data-layout-zone="layout:entry-path">
          <button type="button" onClick={() => props.onEntryPathChange('host')}>
            ホスト（部屋を作る）
          </button>
          <button type="button" className="secondary" onClick={() => props.onEntryPathChange('join')}>
            参加（入室）
          </button>
        </div>
      )}

      {props.layoutZones['layout:entry-profile'] && (
        <div className="card layout-zone" data-layout-zone="layout:entry-profile">
          <button
            type="button"
            className="link-back secondary"
            onClick={() => props.onEntryPathChange('pick')}
          >
            ← 戻る
          </button>
          <label htmlFor="name">表示名</label>
          <input
            id="name"
            value={props.displayName}
            onChange={(e) => props.onDisplayNameChange(e.target.value)}
            placeholder="たろう"
          />
          <label htmlFor="color">識別色</label>
          <select
            id="color"
            value={props.color}
            onChange={(e) => props.onColorChange(e.target.value as PlayerColor)}
          >
            {props.colorOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}

      {props.layoutZones['layout:entry-host'] && (
        <div className="card layout-zone" data-layout-zone="layout:entry-host">
          <button type="button" disabled={props.busy} onClick={props.onCreateRoom}>
            部屋を作成
          </button>
        </div>
      )}

      {props.layoutZones['layout:entry-join'] && (
        <div className="card layout-zone" data-layout-zone="layout:entry-join">
          <label htmlFor="room">部屋コード</label>
          <input
            id="room"
            value={props.roomId}
            onChange={(e) => props.onRoomIdChange(e.target.value)}
            placeholder="ABC123"
          />
          <button type="button" disabled={props.busy} onClick={props.onJoinRoom}>
            入室
          </button>
        </div>
      )}
    </div>
  );
}