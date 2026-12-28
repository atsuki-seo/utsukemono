import type { GuardViolation } from '../presentation/types.js';

const GUARD_COPY: Record<GuardViolation, string> = {
  'G:in_room_no_room_loading': '部屋を読み込み中…',
  'G:in_room_no_room_missing': '部屋が見つかりません',
  'G:auth_pending': '認証中…',
  'G:playing_null_phase': '部屋データが不正です（フェーズ）',
  'G:waiting_has_phase': '部屋データが不正です（待機）',
  'G:finished_has_phase': '部屋データが不正です（終了）',
  'G:in_room_no_room': '部屋に接続できません',
};

export function formatGuardMessage(guard: GuardViolation): string {
  return GUARD_COPY[guard];
}