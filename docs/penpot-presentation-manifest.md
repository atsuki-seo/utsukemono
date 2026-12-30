# Penpot presentation contract manifest

Authoritative sources: CSS, views, [`apps/web/src/presentation/types.ts`](../apps/web/src/presentation/types.ts), and the live UI render.  
Tests: [`apps/web/test/presentation.test.ts`](../apps/web/test/presentation.test.ts).  
Hi-fi builder (secondary): [`~/Services/penpot/scripts/penpot-presentation-hifi.mjs`](../../Services/penpot/scripts/penpot-presentation-hifi.mjs) (run via `penpot-presentation-bootstrap.mjs`).

Penpot files (team **Default**, project **utsukemono**):

| File | Penpot ID | Role |
|------|-----------|------|
| `utsukemono-ds` | `a53fcb85-8a6d-802f-8009-2c240d321b26` | Shared library (tokens, atoms, organisms) |
| `utsukemono-presentation` | `a53fcb85-8a6d-802f-8009-2c240d73dcfb` | State-matrix screen mocks (linked to DS) |

**Obsolete** (deleted from project; do not reference):  
`a53fcb85-8a6d-802f-8009-2c1cd119d699` (`utsukemono-ds`), `a53fcb85-8a6d-802f-8009-2c1cd11c25e7` (`utsukemono-presentation`),  
`a53fcb85-8a6d-802f-8009-2c20bf7b18e9` (`utsukemono-ds`), `a53fcb85-8a6d-802f-8009-2c20bf78df21` (`utsukemono-presentation`).

## State matrix (Presentation mock rows)

Top-level Penpot frames on `screen/*` pages are named **`matrixId`**. Caps use `CapabilityRegions` keys (`host`, `roleDivine`, `aliveAction`). `error` is sample copy, not a typed field.

| matrixId | ScreenId | EntryPath | host | busy | error | caps (on) | GuardViolation |
|----------|----------|-----------|------|------|-------|-----------|----------------|
| `M-entry-pick` | `entry` | `pick` | — | false | — | — | — |
| `M-entry-host` | `entry` | `host` | — | false | — | — | — |
| `M-entry-join` | `entry` | `join` | — | false | — | — | — |
| `M-entry-host-busy` | `entry` | `host` | — | true | — | — | — |
| `M-entry-host-error` | `entry` | `host` | — | false | 部屋を作成できませんでした | — | — |
| `M-lobby-host` | `lobby` | — | true | false | — | `host` | — |
| `M-lobby-guest` | `lobby` | — | false | false | — | `host` | — |
| `M-lobby-host-busy` | `lobby` | — | true | true | — | `host` | — |
| `M-match-night-host-full` | `match/night` | — | true | false | — | `host`, `roleDivine`, `aliveAction` | — |
| `M-match-night-guest-wolf` | `match/night` | — | false | false | — | `host`, `aliveAction` | — |
| `M-match-night-dead` | `match/night` | — | false | false | — | `host` | — |
| `M-match-day-host` | `match/day` | — | true | false | — | `host` | — |
| `M-match-day-guest` | `match/day` | — | false | false | — | `host` | — |
| `M-match-vote-host-alive` | `match/vote` | — | true | false | — | `host`, `aliveAction` | — |
| `M-match-vote-guest` | `match/vote` | — | false | false | — | `host`, `aliveAction` | — |
| `M-results` | `results` | — | — | — | — | — | — |
| `M-in_room-G-in_room_no_room` | `in_room` | — | — | — | — | — | `G:in_room_no_room` |
| `M-in_room-G-in_room_no_room_loading` | `in_room` | — | — | — | — | — | `G:in_room_no_room_loading` |
| `M-in_room-G-in_room_no_room_missing` | `in_room` | — | — | — | — | — | `G:in_room_no_room_missing` |
| `M-in_room-G-auth_pending` | `in_room` | — | — | — | — | — | `G:auth_pending` |
| `M-in_room-G-playing_null_phase` | `in_room` | — | — | — | — | — | `G:playing_null_phase` |
| `M-in_room-G-waiting_has_phase` | `in_room` | — | — | — | — | — | `G:waiting_has_phase` |
| `M-in_room-G-finished_has_phase` | `in_room` | — | — | — | — | — | `G:finished_has_phase` |

Frame widths: **entry** 420px, **results** / **in_room** 520px, **lobby** / **match/** 960px. Match mock frames are 1280px tall so `layout:match-stage` stays inside the artboard. `layout:match-ll` stays product-off (no chat column on match mocks). Match left column places the viewer's role section at the top, then one section that holds both the player roster and the role deck. Lobby uses three columns: `layout:lobby-aside` (participants), `layout:lobby-main` (vertical role list with per-role `−` / value / `＋` steppers), `layout:lobby-rules` (phase durations in 15-second steps with the same steppers, first-night seer, tie policy). Multi-column screens stretch the outermost section in each column to the same height, except a bottom section that is only controls and the phase heading when the viewer cannot act. Entry host/join use browser history for back; mocks omit in-app Back and トップへ戻る.

**Deadline UI (2025-12):** Lobby `layout:lobby-rules` edits `phaseDurationsSeconds` (night/day/vote) with `−` / `＋` steppers in 15-second steps from 15 to 600. Match `layout:match-stage` includes `PhaseClock` (remaining seconds + depleting bar under the phase heading). Night action uses a color-and-name player list, a role verb (`襲撃する` / `占う` / `護衛する`), and `夜に行動しない` for every viewer including the dead and roles with no night job. Vote uses the same color-and-name list. Day titles the public night result `この夜のできごと` and omits `layout:match-lr`. No manual phase-advance button on match mocks.

**Shipping visual bar:** token, layout, copy, control structure, and PixelMplus fonts follow [`styles.css`](../apps/web/src/styles.css) / views.

## Identifiers from `types.ts`

### `ScreenId`

`entry` | `lobby` | `match/night` | `match/day` | `match/vote` | `results`

`in_room` is a `ScreenProjection` screen, not a `ScreenId`.

### `GuardViolation`

| Key | `guardMessages` copy |
|-----|---------------------|
| `G:in_room_no_room` | 部屋に接続できません |
| `G:in_room_no_room_loading` | 部屋を読み込み中… |
| `G:in_room_no_room_missing` | 部屋が見つかりません |
| `G:auth_pending` | 認証中… |
| `G:playing_null_phase` | 部屋データが不正です（フェーズ） |
| `G:waiting_has_phase` | 部屋データが不正です（待機） |
| `G:finished_has_phase` | 部屋データが不正です（終了） |

### `EntryPath`

`pick` | `host` | `join`

### `CapabilityRegions` keys

| Key | `CAPABILITY_LAYOUT_SLOTS` |
|-----|---------------------------|
| `host` | `layout:shell-header`, `layout:lobby-rules` |
| `roleDivine` | `layout:match-lr` |
| `aliveAction` | `layout:match-stage` |

### `LayoutZoneId`

`layout:shell-header`, `layout:entry-brand`, `layout:entry-path`, `layout:entry-profile`, `layout:entry-host`, `layout:entry-join`, `layout:in-room-guard`, `layout:lobby-aside`, `layout:lobby-main`, `layout:lobby-rules`, `layout:lobby-host-hint`, `layout:match-ul`, `layout:match-ll` (product off), `layout:match-lr`, `layout:match-stage`, `layout:results-main`

## Component slash convention (Penpot library)

| Slash path | Purpose |
|------------|---------|
| `screens/<ScreenId>` | Screen shell (first matrix row per screen) |
| `organisms/PlayerRoster` | Roster list pattern |
| `organisms/role-tile/*` | Role deck tiles |
| `atom/button`, `atom/input`, `atom/select`, `atom/color-picker`, `atom/card`, `atom/error` | Atoms |
| `tokens/<dtcg-name>` | CSS `:root` chips with name and value captions (`tokens-css` page) |

## Penpot pages

### `utsukemono-ds`

`tokens-css`, `atoms`, `organisms`, `flow/statechart`

### `utsukemono-presentation`

`flow/statechart`, `screen/entry`, `screen/lobby`, `screen/match/night`, `screen/match/day`, `screen/match/vote`, `screen/results`, `screen/in_room`

## CSS `:root` → DTCG token map (baseline)

Source: [`apps/web/src/styles.css`](../apps/web/src/styles.css) `:root`

| DTCG name | CSS variable | Value |
|-----------|--------------|-------|
| `color.bg` | `--bg` | `#0f1419` |
| `color.surface` | `--surface` | `#1a2332` |
| `color.surface.deep` | `--surface-deep` | `#121a26` |
| `color.accent` | `--accent` | `#c45c26` |
| `color.accent.soft` | `--accent-soft` | `#e8a87c` |
| `color.text` | `--text` | `#f4f1ea` |
| `color.muted` | `--muted` | `#8b9cb3` |
| `color.danger` | `--danger` | `#b33a3a` |
| `color.border.subtle` | `--border-subtle` | `#2a3548` |
| `color.border.muted` | `--border-muted` | `#2e3d54` |
| `color.border.control` | `--border-control` | `#3a4a62` |
| `dimension.radius.card` | `--radius-card` | `12px` |
| `dimension.radius.control` | `--radius-control` | `8px` |

## Verification oracle

```bash
npm run test -w @utsukemono/web -- presentation
```

```bash
cd ~/Services/penpot
PENPOT_PRES_FILE=a53fcb85-8a6d-802f-8009-2c240d73dcfb node scripts/penpot-presentation-verify-names.mjs
# expect bad: [] and matrixFound: 23
```

Penpot MCP:

- `has_file_libraries` on `utsukemono-presentation` → `true`
- `get_library_file_references` on DS id → lists `utsukemono-presentation`
- All **`matrixId`** rows in the state matrix table → top-level frame names present (23/23)

Bootstrap / regen (creates content on empty files; pass the current IDs):

```bash
cd ~/Services/penpot
PENPOT_DS_FILE=a53fcb85-8a6d-802f-8009-2c240d321b26 \
PENPOT_PRES_FILE=a53fcb85-8a6d-802f-8009-2c240d73dcfb \
node scripts/penpot-presentation-bootstrap.mjs
```

Naming audit: `penpot-presentation-verify-names.mjs` (requires `PENPOT_PRES_FILE`; allows `M-*` matrix frames, `layout:*`, `flow/statechart` contract frames, nested `atom/*`, `organisms/*`).

Flow diagrams (`utsukemono-ds` and `utsukemono-presentation` `flow/statechart`) use rounded orthogonal connectors from [`penpot-presentation-flow.mjs`](../../Services/penpot/scripts/penpot-presentation-flow.mjs). Forward edges attach to left/right sides; return and skip edges use separate lanes so arrows and labels do not sit on state boxes.
