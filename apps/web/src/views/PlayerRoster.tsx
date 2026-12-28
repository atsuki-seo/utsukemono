import type { PlayerRow } from '../gameHost.js';

type Props = {
  players: PlayerRow[];
  showDeathMarker?: boolean;
};

export function PlayerRoster({ players, showDeathMarker = true }: Props) {
  return (
    <ul className="players">
      {players.map((p) => (
        <li key={p.id}>
          <span className="swatch" style={{ background: p.color }} />
          {p.displayName}
          {showDeathMarker && !p.isAlive && ' （死亡）'}
        </li>
      ))}
    </ul>
  );
}