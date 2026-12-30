import {
  ActiveGame,
  CompletedRound,
  CompletedSet,
  FinishType,
  GameConfig,
  ManualRow,
  Participant,
  PenaltyCategory,
  PenaltyEntry,
  RoundEntry,
  ScoringSystem,
  SetSystem,
  StoredAppState,
} from '../types/game';

export const STORAGE_KEY = 'okey101_defter_state_v2';
const LEGACY_STORAGE_KEY = 'okey101_defter_state_v1';

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Safe numeric expression parser for manual Excel cells and custom round inputs.
 * Supports negative numbers and +/- chains like "101+45", "-101", "202-20".
 * Never uses eval().
 */
export function parseSimpleScore(raw: string | undefined | null): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/\s+/g, '').replace(/,/g, '.');
  if (!cleaned) return 0;
  // Match signed integer/decimal tokens: e.g. "+101", "-45", "12"
  const tokens = cleaned.match(/[+-]?\d+(?:\.\d+)?/g);
  if (!tokens) return 0;
  const sum = tokens.reduce((acc, tok) => {
    const n = parseFloat(tok);
    return Number.isFinite(n) ? acc + n : acc;
  }, 0);
  return Math.round(sum);
}

export function isSimpleScoreExpression(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const cleaned = raw.replace(/\s+/g, '');
  return /\d[+-]\d/.test(cleaned);
}

export function getParticipantLines(
  p: Participant,
  mode: GameConfig['mode']
): [string] | [string, string] {
  if (mode === 'pairs' && p.members) {
    return [
      p.members[0].trim() || 'Oyuncu 1',
      p.members[1].trim() || 'Oyuncu 2',
    ];
  }
  return [p.name.trim() || 'Oyuncu'];
}

export function getDefaultParticipants(mode: GameConfig['mode']): Participant[] {
  if (mode === 'pairs') {
    return [
      { id: 't1', name: 'Oyuncu 1 / Oyuncu 2', members: ['Oyuncu 1', 'Oyuncu 2'] },
      { id: 't2', name: 'Oyuncu 3 / Oyuncu 4', members: ['Oyuncu 3', 'Oyuncu 4'] },
    ];
  }
  return [
    { id: 'p1', name: 'Oyuncu 1' },
    { id: 'p2', name: 'Oyuncu 2' },
    { id: 'p3', name: 'Oyuncu 3' },
    { id: 'p4', name: 'Oyuncu 4' },
  ];
}

export const DEFAULT_CONFIG: GameConfig = {
  mode: 'pairs',
  ledgerMode: 'guided',
  scoringSystem: 'klasik',
  gameType: 'katlamasiz',
  rules: {
    okeyFinishDouble: true,
    eldenFinishDouble: true,
    doubleOpenPenalty: true,
  },
  roundsPerSet: 7,
  setSystem: 'single',
  participants: getDefaultParticipants('pairs'),
};

export function createEmptyManualRows(
  participants: Participant[],
  setNumber: number,
  count: number
): ManualRow[] {
  return Array.from({ length: count }, (_, idx) => {
    const values: Record<string, string> = {};
    for (const p of participants) {
      values[p.id] = '';
    }
    return {
      id: createId('mrow'),
      setNumber,
      label: `${idx + 1}. El`,
      values,
      createdAt: Date.now() + idx,
    };
  });
}

export function createFreshGame(config: GameConfig): ActiveGame {
  const now = Date.now();
  const normalizedParticipants: Participant[] = config.participants.map((p, index) => {
    if (config.mode === 'pairs') {
      const m1 = p.members?.[0]?.trim() || `Oyuncu ${index * 2 + 1}`;
      const m2 = p.members?.[1]?.trim() || `Oyuncu ${index * 2 + 2}`;
      return {
        id: p.id,
        name: `${m1} / ${m2}`,
        members: [m1, m2],
      };
    }
    return {
      id: p.id,
      name: p.name.trim() || `Oyuncu ${index + 1}`,
    };
  });

  // In Serbest Defter (manual Excel mode), pre-create clean ruled rows ready for direct entry
  const initialRowCount =
    config.ledgerMode === 'manual'
      ? config.roundsPerSet ?? 5
      : 0;

  return {
    id: createId('game'),
    config: {
      ...config,
      ledgerMode: config.ledgerMode ?? 'guided',
      participants: normalizedParticipants,
    },
    currentSet: 1,
    maxSetCreated: 1,
    rounds: [],
    manualRows:
      initialRowCount > 0
        ? createEmptyManualRows(normalizedParticipants, 1, initialRowCount)
        : [],
    manualPenalties: [],
    completedSets: [],
    currentPenalties: [],
    createdAt: now,
    updatedAt: now,
    isFinished: false,
    matchWinnerId: null,
  };
}

function migrateLegacyGame(rawGame: Partial<ActiveGame>): ActiveGame | null {
  if (!rawGame || !rawGame.config || !Array.isArray(rawGame.config.participants)) {
    return null;
  }
  const currentSet =
    typeof rawGame.currentSet === 'number' && rawGame.currentSet >= 1
      ? rawGame.currentSet
      : 1;
  const completedSets = Array.isArray(rawGame.completedSets)
    ? rawGame.completedSets
    : [];
  const rounds = Array.isArray(rawGame.rounds) ? rawGame.rounds : [];
  const manualRows = Array.isArray(rawGame.manualRows) ? rawGame.manualRows : [];
  const manualPenalties = Array.isArray(rawGame.manualPenalties)
    ? rawGame.manualPenalties
    : [];
  const maxRoundSet = rounds.reduce((m, r) => Math.max(m, r.setNumber || 1), 1);
  const maxManualSet = manualRows.reduce((m, r) => Math.max(m, r.setNumber || 1), 1);
  const maxCompletedSet = completedSets.reduce(
    (m, s) => Math.max(m, s.setNumber || 1),
    1
  );
  const maxSetCreated = Math.max(
    rawGame.maxSetCreated ?? 1,
    currentSet,
    maxRoundSet,
    maxManualSet,
    maxCompletedSet
  );

  const mode = rawGame.config.mode ?? 'pairs';
  const participants: Participant[] = rawGame.config.participants.map((p, idx) => {
    if (mode === 'pairs') {
      const m1 = p.members?.[0]?.trim() || `Oyuncu ${idx * 2 + 1}`;
      const m2 = p.members?.[1]?.trim() || `Oyuncu ${idx * 2 + 2}`;
      return { id: p.id, name: `${m1} / ${m2}`, members: [m1, m2] };
    }
    return { id: p.id, name: p.name || `Oyuncu ${idx + 1}` };
  });

  return {
    id: rawGame.id || createId('game'),
    config: {
      ...DEFAULT_CONFIG,
      ...rawGame.config,
      ledgerMode: rawGame.config.ledgerMode ?? 'guided',
      scoringSystem: rawGame.config.scoringSystem ?? 'klasik',
      participants,
    },
    currentSet,
    maxSetCreated,
    rounds,
    manualRows,
    manualPenalties,
    completedSets,
    currentPenalties: Array.isArray(rawGame.currentPenalties)
      ? rawGame.currentPenalties
      : [],
    createdAt: rawGame.createdAt ?? Date.now(),
    updatedAt: rawGame.updatedAt ?? Date.now(),
    isFinished: Boolean(rawGame.isFinished),
    matchWinnerId: rawGame.matchWinnerId ?? null,
  };
}

export function loadStoredState(): StoredAppState {
  const fallback: StoredAppState = {
    version: 2,
    screen: 'setup',
    viewingSetNumber: 1,
    activeGame: null,
    undoStack: [],
    lastConfig: DEFAULT_CONFIG,
  };

  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredAppState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const activeGame = parsed.activeGame ? migrateLegacyGame(parsed.activeGame) : null;
    const screen = activeGame && parsed.screen ? parsed.screen : 'setup';
    const maxSet = activeGame ? activeGame.maxSetCreated : 1;
    const requestedViewing =
      typeof parsed.viewingSetNumber === 'number' && parsed.viewingSetNumber >= 1
        ? parsed.viewingSetNumber
        : activeGame?.currentSet ?? 1;
    const viewingSetNumber = Math.min(Math.max(1, requestedViewing), maxSet);

    return {
      version: 2,
      screen,
      viewingSetNumber,
      activeGame,
      undoStack: Array.isArray(parsed.undoStack)
        ? parsed.undoStack
            .map((g) => migrateLegacyGame(g))
            .filter((g): g is ActiveGame => g !== null)
            .slice(-15)
        : [],
      lastConfig: parsed.lastConfig
        ? {
            ...DEFAULT_CONFIG,
            ...parsed.lastConfig,
            ledgerMode: parsed.lastConfig.ledgerMode ?? 'guided',
            scoringSystem: parsed.lastConfig.scoringSystem ?? 'klasik',
          }
        : DEFAULT_CONFIG,
    };
  } catch {
    return fallback;
  }
}

export function saveStoredState(state: StoredAppState): void {
  try {
    const trimmed: StoredAppState = {
      ...state,
      version: 2,
      undoStack: state.undoStack.slice(-15),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function getSetsNeededToWin(setSystem: SetSystem): number {
  if (setSystem === 'bo3') return 2;
  if (setSystem === 'bo5') return 3;
  if (setSystem === 'bo7') return 4;
  return 1;
}

export function getMaxSetsCount(setSystem: SetSystem): number {
  if (setSystem === 'bo3') return 3;
  if (setSystem === 'bo5') return 5;
  if (setSystem === 'bo7') return 7;
  return 1;
}

export function getDefaultFinishBonus(
  scoringSystem: ScoringSystem,
  finishType: FinishType
): number {
  if (finishType === 'none') return 0;
  if (scoringSystem === 'bizim') return 0;
  if (finishType === 'elden') return -202;
  return -101;
}

export function calculateYandanPenalty(
  category: PenaltyCategory,
  tileValue: number
): number {
  const safeVal = Math.max(0, Math.round(tileValue || 0));
  if (category === 'yandan_cift') return safeVal * 20;
  return safeVal * 10;
}

export function sumPenaltiesForParticipant(
  penalties: PenaltyEntry[],
  participantId: string
): number {
  return penalties
    .filter((p) => p.participantId === participantId)
    .reduce((sum, p) => sum + p.amount, 0);
}

export function calculateManualSetBreakdown(
  game: ActiveGame,
  setNumber: number
): {
  scores: Record<string, number>;
  penalties: Record<string, number>;
  totals: Record<string, number>;
} {
  const scores: Record<string, number> = {};
  const penalties: Record<string, number> = {};
  const totals: Record<string, number> = {};

  for (const p of game.config.participants) {
    scores[p.id] = 0;
    penalties[p.id] = 0;
    totals[p.id] = 0;
  }

  for (const row of game.manualRows) {
    if (row.setNumber !== setNumber) continue;
    for (const p of game.config.participants) {
      scores[p.id] += parseSimpleScore(row.values[p.id]);
    }
  }

  for (const pen of game.manualPenalties) {
    if (pen.setNumber !== setNumber) continue;
    if (penalties[pen.participantId] !== undefined) {
      penalties[pen.participantId] += parseSimpleScore(pen.value);
    }
  }

  for (const p of game.config.participants) {
    totals[p.id] = scores[p.id] + penalties[p.id];
  }

  return { scores, penalties, totals };
}

/**
 * Total score for a specific set number.
 * Automatically sums guided rounds OR manual Excel rows & penalties cleanly.
 */
export function calculateSetTotals(
  game: ActiveGame,
  setNumber: number
): Record<string, number> {
  if (game.config.ledgerMode === 'manual') {
    return calculateManualSetBreakdown(game, setNumber).totals;
  }

  const totals: Record<string, number> = {};
  for (const p of game.config.participants) {
    totals[p.id] = 0;
  }

  for (const round of game.rounds) {
    if (round.setNumber === setNumber) {
      for (const p of game.config.participants) {
        totals[p.id] += round.entries[p.id]?.netScore ?? 0;
      }
    }
  }

  if (setNumber === game.currentSet && !game.isFinished) {
    for (const penalty of game.currentPenalties) {
      if (totals[penalty.participantId] !== undefined) {
        totals[penalty.participantId] += penalty.amount;
      }
    }
  }

  return totals;
}

export function calculateActiveSetTotals(game: ActiveGame): Record<string, number> {
  return calculateSetTotals(game, game.currentSet);
}

/**
 * Cumulative totals across ALL sets/rounds (including current live penalties or manual cells).
 */
export function calculateAllTimeTotals(game: ActiveGame): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const p of game.config.participants) {
    totals[p.id] = 0;
  }

  if (game.config.ledgerMode === 'manual') {
    for (const row of game.manualRows) {
      for (const p of game.config.participants) {
        totals[p.id] += parseSimpleScore(row.values[p.id]);
      }
    }
    for (const pen of game.manualPenalties) {
      if (totals[pen.participantId] !== undefined) {
        totals[pen.participantId] += parseSimpleScore(pen.value);
      }
    }
    return totals;
  }

  for (const round of game.rounds) {
    for (const p of game.config.participants) {
      totals[p.id] += round.entries[p.id]?.netScore ?? 0;
    }
  }

  for (const penalty of game.currentPenalties) {
    if (totals[penalty.participantId] !== undefined) {
      totals[penalty.participantId] += penalty.amount;
    }
  }

  return totals;
}

export function calculateSetWins(game: ActiveGame): Record<string, number> {
  const wins: Record<string, number> = {};
  for (const p of game.config.participants) {
    wins[p.id] = 0;
  }
  for (const set of game.completedSets) {
    if (wins[set.winnerId] !== undefined) {
      wins[set.winnerId] += 1;
    }
  }
  return wins;
}

export function getLeaderAndHighest(
  participants: Participant[],
  totals: Record<string, number>
): { leaderIds: string[]; highestIds: string[]; hasSpread: boolean } {
  if (participants.length === 0) {
    return { leaderIds: [], highestIds: [], hasSpread: false };
  }
  const values = participants.map((p) => totals[p.id] ?? 0);
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    return { leaderIds: [], highestIds: [], hasSpread: false };
  }

  return {
    leaderIds: participants.filter((p) => (totals[p.id] ?? 0) === min).map((p) => p.id),
    highestIds: participants.filter((p) => (totals[p.id] ?? 0) === max).map((p) => p.id),
    hasSpread: true,
  };
}

export function getRoundsForSet(game: ActiveGame, setNumber: number): CompletedRound[] {
  return game.rounds.filter((r) => r.setNumber === setNumber);
}

export function getRoundsInCurrentSet(game: ActiveGame): CompletedRound[] {
  return getRoundsForSet(game, game.currentSet);
}

export function getAllSetNumbers(game: ActiveGame): number[] {
  const count = Math.max(
    game.maxSetCreated,
    game.currentSet,
    ...game.completedSets.map((s) => s.setNumber),
    ...game.rounds.map((r) => r.setNumber),
    ...game.manualRows.map((r) => r.setNumber),
    ...game.manualPenalties.map((r) => r.setNumber),
    1
  );
  return Array.from({ length: count }, (_, i) => i + 1);
}

export function getSetStatus(
  game: ActiveGame,
  setNumber: number
): { status: 'active' | 'completed' | 'empty'; completedSet?: CompletedSet } {
  const completedSet = game.completedSets.find((s) => s.setNumber === setNumber);
  if (completedSet) {
    return { status: 'completed', completedSet };
  }
  if (setNumber === game.currentSet && !game.isFinished) {
    return { status: 'active' };
  }
  const roundsCount =
    game.config.ledgerMode === 'manual'
      ? game.manualRows.filter((r) => r.setNumber === setNumber).length
      : getRoundsForSet(game, setNumber).length;
  if (roundsCount > 0 && game.isFinished) {
    const scores = calculateSetTotals(game, setNumber);
    return {
      status: 'completed',
      completedSet: {
        setNumber,
        winnerId: determineLowestScoreWinner(game.config.participants, scores),
        scores,
        roundsPlayed: roundsCount,
        completedAt: Date.now(),
      },
    };
  }
  return { status: 'empty' };
}

export interface RoundDraftInput {
  handScore: number;
  didNotOpen: boolean;
  didNotOpenValue: 202 | 404 | null;
  isDoubleOpen: boolean;
}

export function computeRoundEntry(
  participantId: string,
  draft: RoundDraftInput,
  winnerId: string | null,
  finishType: FinishType,
  finishBonus: number,
  doubleOthersApplied: boolean,
  penalties: PenaltyEntry[]
): RoundEntry {
  const penaltyTotal = sumPenaltiesForParticipant(penalties, participantId);

  if (winnerId === participantId && finishType !== 'none') {
    return {
      handScore: 0,
      didNotOpen: false,
      didNotOpenValue: null,
      isDoubleOpen: false,
      multiplierUsed: 1,
      baseScore: finishBonus,
      penaltyTotal,
      netScore: finishBonus + penaltyTotal,
    };
  }

  // Allow custom negative scores when user enters them directly
  const rawValue = draft.didNotOpen
    ? draft.didNotOpenValue ?? 202
    : Math.round(draft.handScore || 0);

  let multiplier = 1;
  if (draft.isDoubleOpen) {
    multiplier *= 2;
  }
  if (doubleOthersApplied && finishType !== 'none' && finishType !== 'normal') {
    multiplier *= 2;
  }

  const baseScore = rawValue * multiplier;

  return {
    handScore: draft.didNotOpen ? 0 : Math.round(draft.handScore || 0),
    didNotOpen: draft.didNotOpen,
    didNotOpenValue: draft.didNotOpen ? draft.didNotOpenValue ?? 202 : null,
    isDoubleOpen: draft.isDoubleOpen,
    multiplierUsed: multiplier,
    baseScore,
    penaltyTotal,
    netScore: baseScore + penaltyTotal,
  };
}

export function determineLowestScoreWinner(
  participants: Participant[],
  scores: Record<string, number>
): string {
  let winner = participants[0].id;
  let minScore = scores[winner] ?? 0;

  for (const p of participants) {
    const score = scores[p.id] ?? 0;
    if (score < minScore) {
      minScore = score;
      winner = p.id;
    }
  }
  return winner;
}

export function recomputeCompletedSetsAndMatch(game: ActiveGame): ActiveGame {
  const participants = game.config.participants;
  const updatedSets: CompletedSet[] = [];

  for (const existingSet of game.completedSets) {
    const scores = calculateSetTotals(game, existingSet.setNumber);
    const roundsPlayed =
      game.config.ledgerMode === 'manual'
        ? game.manualRows.filter((r) => r.setNumber === existingSet.setNumber).length
        : game.rounds.filter((r) => r.setNumber === existingSet.setNumber).length;

    if (roundsPlayed === 0) continue;

    updatedSets.push({
      ...existingSet,
      scores,
      roundsPlayed,
      winnerId: determineLowestScoreWinner(participants, scores),
    });
  }

  let matchWinnerId = game.matchWinnerId;
  if (game.isFinished) {
    const allTotals = calculateAllTimeTotals({ ...game, completedSets: updatedSets });
    if (game.config.setSystem !== 'single' && updatedSets.length > 0) {
      const wins: Record<string, number> = {};
      for (const p of participants) wins[p.id] = 0;
      for (const s of updatedSets) wins[s.winnerId] = (wins[s.winnerId] ?? 0) + 1;
      matchWinnerId = [...participants].sort((a, b) => {
        const diff = (wins[b.id] ?? 0) - (wins[a.id] ?? 0);
        if (diff !== 0) return diff;
        return (allTotals[a.id] ?? 0) - (allTotals[b.id] ?? 0);
      })[0].id;
    } else {
      matchWinnerId = determineLowestScoreWinner(participants, allTotals);
    }
  }

  return {
    ...game,
    completedSets: updatedSets,
    matchWinnerId,
  };
}

export interface CompletedSetEvaluation {
  updatedGame: ActiveGame;
  setJustEnded: CompletedSet | null;
  matchJustEnded: boolean;
}

export function finalizeRoundAndCheckSet(
  game: ActiveGame,
  newRound: CompletedRound,
  clearCurrentPenalties: boolean
): CompletedSetEvaluation {
  const updatedRounds = [...game.rounds, newRound];
  const currentPenalties = clearCurrentPenalties ? [] : game.currentPenalties;
  const now = Date.now();

  let updatedGame: ActiveGame = {
    ...game,
    rounds: updatedRounds,
    currentPenalties,
    updatedAt: now,
  };

  const { roundsPerSet, setSystem, participants } = game.config;
  const roundsThisSet = updatedRounds.filter((r) => r.setNumber === game.currentSet);

  if (roundsPerSet === null) {
    return { updatedGame, setJustEnded: null, matchJustEnded: false };
  }

  if (roundsThisSet.length < roundsPerSet) {
    return { updatedGame, setJustEnded: null, matchJustEnded: false };
  }

  const setScores: Record<string, number> = {};
  for (const p of participants) {
    setScores[p.id] = roundsThisSet.reduce(
      (sum, r) => sum + (r.entries[p.id]?.netScore ?? 0),
      0
    );
  }

  const setWinnerId = determineLowestScoreWinner(participants, setScores);

  const completedSet: CompletedSet = {
    setNumber: game.currentSet,
    winnerId: setWinnerId,
    scores: setScores,
    roundsPlayed: roundsThisSet.length,
    completedAt: now,
  };

  const updatedSets = [
    ...game.completedSets.filter((s) => s.setNumber !== game.currentSet),
    completedSet,
  ].sort((a, b) => a.setNumber - b.setNumber);

  if (setSystem === 'single') {
    updatedGame = {
      ...updatedGame,
      completedSets: updatedSets,
      isFinished: true,
      matchWinnerId: setWinnerId,
    };
    return {
      updatedGame,
      setJustEnded: completedSet,
      matchJustEnded: true,
    };
  }

  const neededWins = getSetsNeededToWin(setSystem);
  const winsForWinner = updatedSets.filter((s) => s.winnerId === setWinnerId).length;
  const maxSets = getMaxSetsCount(setSystem);

  if (winsForWinner >= neededWins || updatedSets.length >= maxSets) {
    updatedGame = {
      ...updatedGame,
      completedSets: updatedSets,
      isFinished: true,
      matchWinnerId: setWinnerId,
    };
    return {
      updatedGame,
      setJustEnded: completedSet,
      matchJustEnded: true,
    };
  }

  const nextSetNum = game.currentSet + 1;
  updatedGame = {
    ...updatedGame,
    completedSets: updatedSets,
    currentSet: nextSetNum,
    maxSetCreated: Math.max(game.maxSetCreated, nextSetNum),
  };

  return {
    updatedGame,
    setJustEnded: completedSet,
    matchJustEnded: false,
  };
}

export function startManualNewSet(game: ActiveGame): ActiveGame {
  const now = Date.now();
  const hasPlayedContent =
    game.config.ledgerMode === 'manual'
      ? game.manualRows.some((r) => r.setNumber === game.currentSet)
      : getRoundsForSet(game, game.currentSet).length > 0;
  const updatedSets = [...game.completedSets];

  if (
    hasPlayedContent &&
    !updatedSets.some((s) => s.setNumber === game.currentSet)
  ) {
    const scores = calculateSetTotals(game, game.currentSet);
    const roundsCount =
      game.config.ledgerMode === 'manual'
        ? game.manualRows.filter((r) => r.setNumber === game.currentSet).length
        : getRoundsForSet(game, game.currentSet).length;
    updatedSets.push({
      setNumber: game.currentSet,
      winnerId: determineLowestScoreWinner(game.config.participants, scores),
      scores,
      roundsPlayed: roundsCount,
      completedAt: now,
    });
  }

  const nextSet = Math.max(game.maxSetCreated, game.currentSet) + 1;
  const newRows =
    game.config.ledgerMode === 'manual'
      ? createEmptyManualRows(
          game.config.participants,
          nextSet,
          game.config.roundsPerSet ?? 5
        )
      : [];

  return {
    ...game,
    currentSet: nextSet,
    maxSetCreated: nextSet,
    manualRows: [...game.manualRows, ...newRows],
    completedSets: updatedSets.sort((a, b) => a.setNumber - b.setNumber),
    currentPenalties: [],
    isFinished: false,
    matchWinnerId: null,
    updatedAt: now,
  };
}

export function renumberRounds(rounds: CompletedRound[]): CompletedRound[] {
  const perSetCounter: Record<number, number> = {};
  return rounds.map((r, idx) => {
    const nextInSet = (perSetCounter[r.setNumber] ?? 0) + 1;
    perSetCounter[r.setNumber] = nextInSet;
    return {
      ...r,
      globalRoundNumber: idx + 1,
      roundInSet: nextInSet,
    };
  });
}

export interface PlayerStats {
  participantId: string;
  name: string;
  totalScore: number;
  totalPenalties: number;
  penaltyCount: number;
  finishCount: number;
  specialFinishCount: number;
  highestRound: number;
  didNotOpenCount: number;
  setWins: number;
}

export function computeGameStats(game: ActiveGame): {
  rankings: PlayerStats[];
  mostPenalized: PlayerStats | null;
  mostFinishes: PlayerStats | null;
  highestSingleRound: { name: string; score: number; roundNumber: number } | null;
} {
  const allTotals = calculateAllTimeTotals(game);
  const setWins = calculateSetWins(game);

  const statsMap: Record<string, PlayerStats> = {};
  for (const p of game.config.participants) {
    statsMap[p.id] = {
      participantId: p.id,
      name: p.name,
      totalScore: allTotals[p.id] ?? 0,
      totalPenalties: 0,
      penaltyCount: 0,
      finishCount: 0,
      specialFinishCount: 0,
      highestRound: 0,
      didNotOpenCount: 0,
      setWins: setWins[p.id] ?? 0,
    };
  }

  let highestSingleRound: { name: string; score: number; roundNumber: number } | null = null;

  if (game.config.ledgerMode === 'manual') {
    for (const pen of game.manualPenalties) {
      const s = statsMap[pen.participantId];
      if (s) {
        const amt = parseSimpleScore(pen.value);
        if (amt !== 0) {
          s.totalPenalties += amt;
          s.penaltyCount += 1;
        }
      }
    }
    game.manualRows.forEach((row, idx) => {
      for (const p of game.config.participants) {
        const amt = parseSimpleScore(row.values[p.id]);
        const s = statsMap[p.id];
        if (!s) continue;
        if (amt > s.highestRound) s.highestRound = amt;
        if (!highestSingleRound || amt > highestSingleRound.score) {
          if (amt > 0) {
            highestSingleRound = {
              name: p.name,
              score: amt,
              roundNumber: idx + 1,
            };
          }
        }
      }
    });
  } else {
    for (const round of game.rounds) {
      if (round.winnerId && round.finishType !== 'none' && statsMap[round.winnerId]) {
        statsMap[round.winnerId].finishCount += 1;
        if (round.finishType === 'okey' || round.finishType === 'elden') {
          statsMap[round.winnerId].specialFinishCount += 1;
        }
      }

      for (const pen of round.penalties) {
        const s = statsMap[pen.participantId];
        if (s) {
          s.totalPenalties += pen.amount;
          s.penaltyCount += 1;
        }
      }

      for (const p of game.config.participants) {
        const entry = round.entries[p.id];
        const s = statsMap[p.id];
        if (!entry || !s) continue;
        if (entry.didNotOpen) s.didNotOpenCount += 1;
        if (entry.netScore > s.highestRound) {
          s.highestRound = entry.netScore;
        }
        if (!highestSingleRound || entry.netScore > highestSingleRound.score) {
          if (entry.netScore > 0) {
            highestSingleRound = {
              name: p.name,
              score: entry.netScore,
              roundNumber: round.globalRoundNumber,
            };
          }
        }
      }
    }

    for (const pen of game.currentPenalties) {
      const s = statsMap[pen.participantId];
      if (s) {
        s.totalPenalties += pen.amount;
        s.penaltyCount += 1;
      }
    }
  }

  const rankings = Object.values(statsMap).sort((a, b) => {
    if (game.config.setSystem !== 'single' && b.setWins !== a.setWins) {
      return b.setWins - a.setWins;
    }
    return a.totalScore - b.totalScore;
  });

  const withPenalties = rankings.filter((r) => r.totalPenalties > 0);
  const mostPenalized =
    withPenalties.length > 0
      ? [...withPenalties].sort((a, b) => b.totalPenalties - a.totalPenalties)[0]
      : null;

  const withFinishes = rankings.filter((r) => r.finishCount > 0);
  const mostFinishes =
    withFinishes.length > 0
      ? [...withFinishes].sort((a, b) => b.finishCount - a.finishCount)[0]
      : null;

  return {
    rankings,
    mostPenalized,
    mostFinishes,
    highestSingleRound,
  };
}

export function formatSignedScore(val: number): string {
  if (val > 0) return `+${val}`;
  return `${val}`;
}
