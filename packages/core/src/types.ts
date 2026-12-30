export type RoomStatus = 'waiting' | 'playing' | 'finished';

export type PhaseId = 'night' | 'day' | 'vote';

export type PlayerId = string;

export type RoleId = string;

export type FactionId = string;

export type TieVotePolicy =
  | 'noExecutionOnTie'
  | 'randomAmongTied'
  | 'revoteThenRandom';

/** Lobby-configurable phase lengths (seconds). */
export type PhaseDurationsSeconds = {
  night: number;
  day: number;
  vote: number;
};

export const DEFAULT_PHASE_DURATIONS_SECONDS: PhaseDurationsSeconds = {
  night: 30,
  day: 60,
  vote: 30,
};

export type RoleCounts = {
  villager: number;
  werewolf: number;
  seer: number;
  bodyguard: number;
};

export type RulePackSettings = {
  seerActsOnFirstNight: boolean;
  tieVotePolicy: TieVotePolicy;
  phaseDurationsSeconds: PhaseDurationsSeconds;
  roleCounts: RoleCounts;
};

export type RoleDefinition = {
  id: RoleId;
  factionId: FactionId;
  activePhases: PhaseId[];
  ui: {
    label: string;
    description: string;
    shortLabel?: string;
    iconKey?: string;
  };
  nightActionKind?: 'protect' | 'kill' | 'divine';
};

export type NightActionKind = NonNullable<RoleDefinition['nightActionKind']>;

export type WinPredicate = {
  id: string;
  factionId: FactionId;
  description: string;
};

export type RulePack = {
  id: string;
  name: string;
  factions: { id: FactionId; label: string }[];
  roles: RoleDefinition[];
  defaultSettings: RulePackSettings;
  playPhaseCycle: PhaseId[];
  nightResolutionOrder: NightActionKind[];
  winPredicates: WinPredicate[];
};

export type PlayerPublic = {
  id: PlayerId;
  isAlive: boolean;
};

export type PlayerPrivate = PlayerPublic & {
  roleId: RoleId;
};

export type NightActionDraft = {
  playerId: PlayerId;
  targetId: PlayerId | null;
  skip: boolean;
  locked: boolean;
};

export type VoteDraft = {
  voterId: PlayerId;
  targetId: PlayerId | null;
  locked: boolean;
};

export type WinnerInfo = {
  factionId: FactionId;
  predicateId: string;
} | null;

export type GameState = {
  status: RoomStatus;
  phase: PhaseId | null;
  day: number;
  settings: RulePackSettings;
  rulePackId: string;
  players: PlayerPrivate[];
  nightActions: NightActionDraft[];
  votes: VoteDraft[];
  winner: WinnerInfo;
  /** 前夜に護衛したプレイヤー（連続護衛禁止用） */
  lastProtectedTargetId: PlayerId | null;
};