export type GameMode = 'pairs' | 'singles';
export type LedgerMode = 'guided' | 'manual';
export type ScoringSystem = 'klasik' | 'bizim';
export type GameType = 'katlamali' | 'katlamasiz';
export type SetSystem = 'single' | 'bo3' | 'bo5' | 'bo7';
export type RoundsPerSet = 3 | 5 | 7 | 9 | 11 | null;

export interface GameRules {
  okeyFinishDouble: boolean;
  eldenFinishDouble: boolean;
  doubleOpenPenalty: boolean;
}

export interface Participant {
  id: string;
  /** Singles: player name. Pairs: derived display name "Ali / Veli" kept in sync with members */
  name: string;
  /** In pairs mode, stores the two individual player names (no team names) */
  members?: [string, string];
}

export interface GameConfig {
  mode: GameMode;
  ledgerMode: LedgerMode;
  scoringSystem: ScoringSystem;
  gameType: GameType;
  rules: GameRules;
  roundsPerSet: RoundsPerSet;
  setSystem: SetSystem;
  participants: Participant[];
}

export type PenaltyCategory =
  | 'islek'
  | 'yandan_normal'
  | 'yandan_cift'
  | 'sure_hata'
  | 'cift_okey'
  | 'ozel';

export interface PenaltyEntry {
  id: string;
  participantId: string;
  /** Specific individual player name who made the mistake (used in pairs mode) */
  memberName?: string;
  category: PenaltyCategory;
  /** For yandan_normal / yandan_cift: the taken tile numeric value N */
  tileValue?: number;
  /** Whether user manually overrode the automatic N*10 or N*20 calculation */
  manualOverride?: boolean;
  amount: number;
  note?: string;
  createdAt: number;
}

export type FinishType = 'none' | 'normal' | 'okey' | 'elden';

export interface RoundEntry {
  handScore: number;
  didNotOpen: boolean;
  didNotOpenValue: 202 | 404 | null;
  isDoubleOpen: boolean;
  /** Optional raw expression or custom adjustment */
  multiplierUsed?: number;
  /** Score derived from hand remainder, multipliers, or finish bonus */
  baseScore: number;
  /** Sum of penalties recorded during this round */
  penaltyTotal: number;
  /** Final net round score = baseScore + penaltyTotal */
  netScore: number;
}

export interface CompletedRound {
  id: string;
  setNumber: number;
  roundInSet: number;
  globalRoundNumber: number;
  winnerId: string | null;
  finishType: FinishType;
  finishBonus: number;
  doubleOthersApplied: boolean;
  entries: Record<string, RoundEntry>;
  penalties: PenaltyEntry[];
  completedAt: number;
}

export interface ManualRow {
  id: string;
  setNumber: number;
  label: string;
  /** Raw editable string per participantId (supports integers, negatives, and simple +/- sums like "101+45") */
  values: Record<string, string>;
  createdAt: number;
}

export interface ManualPenaltyItem {
  id: string;
  setNumber: number;
  participantId: string;
  /** Raw editable string (e.g. "101", "-50", "70+30") */
  value: string;
  /** Free short label (e.g. "işlek", "Ali", "yandan") */
  label: string;
  createdAt: number;
}

export interface CompletedSet {
  setNumber: number;
  winnerId: string;
  scores: Record<string, number>;
  roundsPlayed: number;
  completedAt: number;
}

export type AppScreen = 'setup' | 'scorepad' | 'set_summary' | 'results';

export interface ActiveGame {
  id: string;
  config: GameConfig;
  /** The currently live/active set number where new rounds & penalties are added */
  currentSet: number;
  /** Highest set number created so far (always >= currentSet) */
  maxSetCreated: number;
  rounds: CompletedRound[];
  /** Manual (Excel-like) score rows */
  manualRows: ManualRow[];
  /** Manual inline penalty entries placed cleanly beneath each column */
  manualPenalties: ManualPenaltyItem[];
  completedSets: CompletedSet[];
  currentPenalties: PenaltyEntry[];
  createdAt: number;
  updatedAt: number;
  isFinished: boolean;
  matchWinnerId: string | null;
}

export interface StoredAppState {
  version: number;
  screen: AppScreen;
  /** Persisted set number currently being viewed in the ledger */
  viewingSetNumber: number;
  activeGame: ActiveGame | null;
  undoStack: ActiveGame[];
  lastConfig: GameConfig;
}

export const PENALTY_CATEGORY_LABELS: Record<PenaltyCategory, string> = {
  islek: 'İşlek Attı',
  yandan_normal: 'Yandan Açtı (Normal)',
  yandan_cift: 'Yandan Çift Açtı',
  sure_hata: 'Süre / Hata',
  cift_okey: 'Çift / Okey Cezası',
  ozel: 'Özel Ceza',
};

export const PENALTY_SHORT_LABELS: Record<PenaltyCategory, string> = {
  islek: 'işlek',
  yandan_normal: 'yandan',
  yandan_cift: 'yandan çift',
  sure_hata: 'hata',
  cift_okey: 'okey/çift',
  ozel: 'özel',
};

export const FINISH_TYPE_LABELS: Record<FinishType, string> = {
  none: 'Biten Yok',
  normal: 'Normal Bitiş',
  okey: 'Okeyle Bitiş',
  elden: 'Elden (Kafa)',
};

export const SET_SYSTEM_LABELS: Record<SetSystem, string> = {
  single: 'Tek Set',
  bo3: 'Best of 3',
  bo5: 'Best of 5',
  bo7: 'Best of 7',
};

export const SCORING_SYSTEM_LABELS: Record<ScoringSystem, string> = {
  klasik: 'Klasik Sistem',
  bizim: 'Bizim Sistem',
};

export const LEDGER_MODE_LABELS: Record<LedgerMode, string> = {
  guided: 'Rehberli',
  manual: 'Serbest Defter',
};
