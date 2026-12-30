import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Trophy,
  Plus,
  Flag,
} from 'lucide-react';
import {
  ActiveGame,
  AppScreen,
  CompletedRound,
  CompletedSet,
  GameConfig,
  PenaltyEntry,
  StoredAppState,
} from './types/game';
import {
  calculateAllTimeTotals,
  createEmptyManualRows,
  createFreshGame,
  createId,
  determineLowestScoreWinner,
  finalizeRoundAndCheckSet,
  loadStoredState,
  recomputeCompletedSetsAndMatch,
  renumberRounds,
  saveStoredState,
  startManualNewSet,
} from './utils/scoring';
import { SetupWizard } from './components/SetupWizard';
import { ScorepadHeader } from './components/ScorepadHeader';
import { LedgerView } from './components/LedgerView';
import { ManualLedgerView } from './components/ManualLedgerView';
import { PenaltyModal } from './components/PenaltyModal';
import { RoundModal } from './components/RoundModal';
import { SettingsMenuModal } from './components/SettingsMenuModal';
import { ResultsScreen } from './components/ResultsScreen';

export default function App() {
  const [state, setState] = useState<StoredAppState>(() => loadStoredState());
  const [penaltyOpen, setPenaltyOpen] = useState(false);
  const [roundOpen, setRoundOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<CompletedRound | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lastCompletedSet, setLastCompletedSet] = useState<CompletedSet | null>(() => {
    const sets = state.activeGame?.completedSets ?? [];
    return sets.length > 0 ? sets[sets.length - 1] : null;
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollPositionsRef = useRef<Record<number, number>>({});

  useEffect(() => {
    saveStoredState(state);
  }, [state]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || state.screen !== 'scorepad') return;
    const saved = scrollPositionsRef.current[state.viewingSetNumber] ?? 0;
    requestAnimationFrame(() => {
      el.scrollTop = saved;
    });
  }, [state.viewingSetNumber, state.screen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (penaltyOpen) setPenaltyOpen(false);
      else if (roundOpen) {
        setRoundOpen(false);
        setEditingRound(null);
      } else if (menuOpen) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [penaltyOpen, roundOpen, menuOpen]);

  const activeGame = state.activeGame;
  const viewingSetNumber = activeGame
    ? Math.min(Math.max(1, state.viewingSetNumber), activeGame.maxSetCreated)
    : 1;

  const switchToSet = (targetSet: number) => {
    if (!activeGame) return;
    const el = scrollContainerRef.current;
    if (el) {
      scrollPositionsRef.current[viewingSetNumber] = el.scrollTop;
    }
    const clamped = Math.min(Math.max(1, targetSet), activeGame.maxSetCreated);
    setState((prev) => ({
      ...prev,
      screen: 'scorepad',
      viewingSetNumber: clamped,
    }));
  };

  const commitGameChange = (
    nextGame: ActiveGame,
    nextScreen?: AppScreen,
    nextViewingSet?: number,
    pushUndo = true
  ) => {
    setState((prev) => ({
      ...prev,
      screen: nextScreen ?? prev.screen,
      viewingSetNumber:
        nextViewingSet ??
        Math.min(prev.viewingSetNumber, nextGame.maxSetCreated),
      activeGame: nextGame,
      undoStack:
        pushUndo && prev.activeGame
          ? [...prev.undoStack.slice(-14), prev.activeGame]
          : prev.undoStack,
      lastConfig: nextGame.config,
    }));
  };

  const handleStartGame = (config: GameConfig) => {
    const fresh = createFreshGame(config);
    scrollPositionsRef.current = {};
    setLastCompletedSet(null);
    setState({
      version: 2,
      screen: 'scorepad',
      viewingSetNumber: 1,
      activeGame: fresh,
      undoStack: [],
      lastConfig: config,
    });
  };

  const handleUndo = () => {
    setState((prev) => {
      if (prev.undoStack.length === 0) return prev;
      const previousGame = prev.undoStack[prev.undoStack.length - 1];
      return {
        ...prev,
        activeGame: previousGame,
        viewingSetNumber: Math.min(previousGame.currentSet, previousGame.maxSetCreated),
        undoStack: prev.undoStack.slice(0, -1),
        screen: previousGame.isFinished ? 'results' : 'scorepad',
      };
    });
  };

  const handleUpdateConfigLive = (patch: Partial<GameConfig>) => {
    if (!activeGame) return;
    const nextConfig: GameConfig = {
      ...activeGame.config,
      ...patch,
    };
    let nextManualRows = activeGame.manualRows;
    // When switching to manual mode mid-game, ensure the viewed set has blank rows ready
    if (
      patch.ledgerMode === 'manual' &&
      !nextManualRows.some((r) => r.setNumber === viewingSetNumber)
    ) {
      nextManualRows = [
        ...nextManualRows,
        ...createEmptyManualRows(
          nextConfig.participants,
          viewingSetNumber,
          nextConfig.roundsPerSet ?? 5
        ),
      ];
    }

    const nextGame: ActiveGame = {
      ...activeGame,
      config: nextConfig,
      manualRows: nextManualRows,
      updatedAt: Date.now(),
    };
    commitGameChange(nextGame);
  };

  // --- Guided mode handlers ---
  const handleAddPenalty = (penalty: PenaltyEntry) => {
    if (!activeGame) return;
    const nextGame: ActiveGame = {
      ...activeGame,
      currentPenalties: [...activeGame.currentPenalties, penalty],
      updatedAt: Date.now(),
    };
    commitGameChange(nextGame, 'scorepad', activeGame.currentSet);
  };

  const handleRemoveCurrentPenalty = (penaltyId: string) => {
    if (!activeGame) return;
    const nextGame: ActiveGame = {
      ...activeGame,
      currentPenalties: activeGame.currentPenalties.filter((p) => p.id !== penaltyId),
      updatedAt: Date.now(),
    };
    commitGameChange(nextGame);
  };

  const handleSaveNewRound = (round: CompletedRound) => {
    if (!activeGame) return;
    const evaluation = finalizeRoundAndCheckSet(activeGame, round, true);
    if (evaluation.setJustEnded) {
      setLastCompletedSet(evaluation.setJustEnded);
    }

    const nextScreen: AppScreen = evaluation.matchJustEnded
      ? 'results'
      : evaluation.setJustEnded
        ? 'set_summary'
        : 'scorepad';

    const nextViewingSet = evaluation.matchJustEnded
      ? evaluation.setJustEnded?.setNumber ?? evaluation.updatedGame.currentSet
      : evaluation.updatedGame.currentSet;

    commitGameChange(evaluation.updatedGame, nextScreen, nextViewingSet);
  };

  const handleUpdateRound = (updated: CompletedRound) => {
    if (!activeGame) return;
    const updatedRounds = activeGame.rounds.map((r) =>
      r.id === updated.id ? updated : r
    );
    const recalculated = recomputeCompletedSetsAndMatch({
      ...activeGame,
      rounds: updatedRounds,
      updatedAt: Date.now(),
    });
    commitGameChange(recalculated);
  };

  const handleDeleteRound = (roundId: string) => {
    if (!activeGame) return;
    const remaining = renumberRounds(
      activeGame.rounds.filter((r) => r.id !== roundId)
    );
    const recalculated = recomputeCompletedSetsAndMatch({
      ...activeGame,
      rounds: remaining,
      updatedAt: Date.now(),
    });
    commitGameChange(recalculated);
  };

  // --- Manual (Excel) mode handlers (no undo stack spam on keystrokes) ---
  const handleUpdateManualCell = (
    rowId: string,
    participantId: string,
    value: string
  ) => {
    if (!activeGame) return;
    const nextRows = activeGame.manualRows.map((row) =>
      row.id === rowId
        ? { ...row, values: { ...row.values, [participantId]: value } }
        : row
    );
    const recalculated = recomputeCompletedSetsAndMatch({
      ...activeGame,
      manualRows: nextRows,
      updatedAt: Date.now(),
    });
    commitGameChange(recalculated, undefined, undefined, false);
  };

  const handleUpdateManualRowLabel = (rowId: string, label: string) => {
    if (!activeGame) return;
    const nextRows = activeGame.manualRows.map((row) =>
      row.id === rowId ? { ...row, label } : row
    );
    commitGameChange(
      { ...activeGame, manualRows: nextRows, updatedAt: Date.now() },
      undefined,
      undefined,
      false
    );
  };

  const handleAddManualRow = () => {
    if (!activeGame) return;
    const currentSetRows = activeGame.manualRows.filter(
      (r) => r.setNumber === viewingSetNumber
    );
    const values: Record<string, string> = {};
    for (const p of activeGame.config.participants) values[p.id] = '';
    const nextRow = {
      id: createId('mrow'),
      setNumber: viewingSetNumber,
      label: `${currentSetRows.length + 1}. El`,
      values,
      createdAt: Date.now(),
    };
    commitGameChange({
      ...activeGame,
      manualRows: [...activeGame.manualRows, nextRow],
      updatedAt: Date.now(),
    });
  };

  const handleDeleteManualRow = (rowId: string) => {
    if (!activeGame) return;
    const nextRows = activeGame.manualRows.filter((r) => r.id !== rowId);
    const recalculated = recomputeCompletedSetsAndMatch({
      ...activeGame,
      manualRows: nextRows,
      updatedAt: Date.now(),
    });
    commitGameChange(recalculated);
  };

  const handleAddManualPenalty = (participantId: string) => {
    if (!activeGame) return;
    const nextPen = {
      id: createId('mpen'),
      setNumber: viewingSetNumber,
      participantId,
      value: '',
      label: '',
      createdAt: Date.now(),
    };
    commitGameChange({
      ...activeGame,
      manualPenalties: [...activeGame.manualPenalties, nextPen],
      updatedAt: Date.now(),
    });
  };

  const handleUpdateManualPenalty = (
    penaltyId: string,
    patch: { value?: string; label?: string }
  ) => {
    if (!activeGame) return;
    const nextPens = activeGame.manualPenalties.map((pen) =>
      pen.id === penaltyId ? { ...pen, ...patch } : pen
    );
    const recalculated = recomputeCompletedSetsAndMatch({
      ...activeGame,
      manualPenalties: nextPens,
      updatedAt: Date.now(),
    });
    commitGameChange(recalculated, undefined, undefined, false);
  };

  const handleDeleteManualPenalty = (penaltyId: string) => {
    if (!activeGame) return;
    const nextPens = activeGame.manualPenalties.filter((p) => p.id !== penaltyId);
    const recalculated = recomputeCompletedSetsAndMatch({
      ...activeGame,
      manualPenalties: nextPens,
      updatedAt: Date.now(),
    });
    commitGameChange(recalculated);
  };

  // --- Shared set/match actions ---
  const handleAddNewSet = () => {
    if (!activeGame) return;
    const el = scrollContainerRef.current;
    if (el) {
      scrollPositionsRef.current[viewingSetNumber] = el.scrollTop;
    }
    const nextGame = startManualNewSet(activeGame);
    commitGameChange(nextGame, 'scorepad', nextGame.currentSet);
  };

  const handleFinishGameManually = () => {
    if (!activeGame) return;
    const totals = calculateAllTimeTotals(activeGame);
    let winnerId: string;

    if (activeGame.completedSets.length > 0) {
      const setWins: Record<string, number> = {};
      for (const p of activeGame.config.participants) setWins[p.id] = 0;
      for (const s of activeGame.completedSets) {
        if (setWins[s.winnerId] !== undefined) setWins[s.winnerId] += 1;
      }
      winnerId = [...activeGame.config.participants].sort((a, b) => {
        const diff = (setWins[b.id] ?? 0) - (setWins[a.id] ?? 0);
        if (diff !== 0) return diff;
        return (totals[a.id] ?? 0) - (totals[b.id] ?? 0);
      })[0].id;
    } else {
      winnerId = determineLowestScoreWinner(activeGame.config.participants, totals);
    }

    const nextGame: ActiveGame = {
      ...activeGame,
      isFinished: true,
      matchWinnerId: winnerId,
      updatedAt: Date.now(),
    };
    commitGameChange(nextGame, 'results');
  };

  const handleRematch = () => {
    if (!activeGame) return;
    const fresh = createFreshGame(activeGame.config);
    scrollPositionsRef.current = {};
    setLastCompletedSet(null);
    setState((prev) => ({
      ...prev,
      screen: 'scorepad',
      viewingSetNumber: 1,
      activeGame: fresh,
      undoStack: [],
      lastConfig: activeGame.config,
    }));
  };

  const handleNewGameReset = () => {
    scrollPositionsRef.current = {};
    setLastCompletedSet(null);
    setState((prev) => ({
      ...prev,
      screen: 'setup',
      viewingSetNumber: 1,
      activeGame: null,
      undoStack: [],
    }));
  };

  const handleGoToSetup = () => {
    setState((prev) => ({
      ...prev,
      screen: 'setup',
    }));
  };

  const handleResumeFromSetup = () => {
    if (!activeGame) return;
    setState((prev) => ({
      ...prev,
      screen: activeGame.isFinished ? 'results' : 'scorepad',
    }));
  };

  const openEditRoundModal = (round: CompletedRound) => {
    setEditingRound(round);
    setRoundOpen(true);
  };

  const openNewRoundModal = () => {
    setEditingRound(null);
    setRoundOpen(true);
  };

  // Setup Wizard view
  if (state.screen === 'setup' || !activeGame) {
    return (
      <SetupWizard
        initialConfig={activeGame?.config ?? state.lastConfig}
        canResume={Boolean(activeGame)}
        onResume={handleResumeFromSetup}
        onStartGame={handleStartGame}
      />
    );
  }

  // Set Break / End of Match Results view
  if (state.screen === 'set_summary' || state.screen === 'results') {
    return (
      <ResultsScreen
        game={activeGame}
        mode={state.screen}
        lastCompletedSet={lastCompletedSet}
        onContinueNextSet={() => {
          setLastCompletedSet(null);
          setState((prev) => ({
            ...prev,
            screen: 'scorepad',
            viewingSetNumber: activeGame.currentSet,
          }));
        }}
        onOpenSetInLedger={(setNum) => {
          switchToSet(setNum);
        }}
        onBackToLedger={() => {
          setState((prev) => ({
            ...prev,
            screen: 'scorepad',
            viewingSetNumber: activeGame.currentSet,
          }));
        }}
        onRematch={handleRematch}
        onNewGame={handleNewGameReset}
      />
    );
  }

  const isManual = activeGame.config.ledgerMode === 'manual';
  const isViewingActiveSet =
    viewingSetNumber === activeGame.currentSet && !activeGame.isFinished;

  return (
    <div className="h-dvh bg-[#FAF9F6] text-[#18181B] flex flex-col overflow-hidden">
      <ScorepadHeader
        game={activeGame}
        viewingSetNumber={viewingSetNumber}
        canUndo={state.undoStack.length > 0}
        onUndo={handleUndo}
        onOpenMenu={() => setMenuOpen(true)}
        onSelectSet={switchToSet}
        onReturnToActiveSet={() => switchToSet(activeGame.currentSet)}
        onAddNewSet={handleAddNewSet}
      />

      <div
        ref={scrollContainerRef}
        onScroll={(e) => {
          scrollPositionsRef.current[viewingSetNumber] = e.currentTarget.scrollTop;
        }}
        className="flex-1 overflow-y-auto overscroll-contain"
      >
        {isManual ? (
          <ManualLedgerView
            game={activeGame}
            viewingSetNumber={viewingSetNumber}
            onUpdateCell={handleUpdateManualCell}
            onUpdateRowLabel={handleUpdateManualRowLabel}
            onAddRow={handleAddManualRow}
            onDeleteRow={handleDeleteManualRow}
            onAddColumnPenalty={handleAddManualPenalty}
            onUpdatePenalty={handleUpdateManualPenalty}
            onDeletePenalty={handleDeleteManualPenalty}
          />
        ) : (
          <LedgerView
            game={activeGame}
            viewingSetNumber={viewingSetNumber}
            onEditRound={openEditRoundModal}
            onRemoveCurrentPenalty={handleRemoveCurrentPenalty}
          />
        )}
      </div>

      {/* Sticky bottom action bar */}
      <div className="shrink-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#D1CBC0] px-3 sm:px-6 pt-2.5 pb-safe">
        <div className="max-w-4xl mx-auto">
          {isManual ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleAddManualRow}
                className="min-h-[50px] px-4 rounded-xl border border-[#D1CBC0] bg-white hover:bg-[#F3F1EC] text-[#18181B] text-sm sm:text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Yeni El Satırı</span>
              </button>

              <button
                type="button"
                onClick={handleFinishGameManually}
                className="min-h-[50px] px-4 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Flag className="w-4 h-4 shrink-0" />
                <span>Sonuçları Gör</span>
              </button>
            </div>
          ) : isViewingActiveSet ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setPenaltyOpen(true)}
                className="min-h-[52px] px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Ceza Yaz</span>
              </button>

              <button
                type="button"
                onClick={openNewRoundModal}
                className="min-h-[52px] px-4 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Eli Bitir</span>
              </button>
            </div>
          ) : activeGame.isFinished ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, screen: 'results' }))}
                className="min-h-[52px] px-4 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 shrink-0" />
                <span>Maç Sonucu</span>
              </button>

              <button
                type="button"
                onClick={handleAddNewSet}
                className="min-h-[52px] px-4 rounded-xl border border-[#D1CBC0] bg-white hover:bg-[#F3F1EC] text-[#18181B] text-sm sm:text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Yeni Set</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchToSet(activeGame.currentSet)}
              className="w-full min-h-[52px] px-4 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Aktif Sete Dön (Set {activeGame.currentSet})</span>
            </button>
          )}
        </div>
      </div>

      {/* Modals & Bottom Sheets */}
      <PenaltyModal
        isOpen={penaltyOpen}
        game={activeGame}
        onClose={() => setPenaltyOpen(false)}
        onAddPenalty={handleAddPenalty}
      />

      <RoundModal
        isOpen={roundOpen}
        game={activeGame}
        editingRound={editingRound}
        onClose={() => {
          setRoundOpen(false);
          setEditingRound(null);
        }}
        onSaveNewRound={handleSaveNewRound}
        onUpdateRound={handleUpdateRound}
        onDeleteRound={handleDeleteRound}
      />

      <SettingsMenuModal
        isOpen={menuOpen}
        game={activeGame}
        canUndo={state.undoStack.length > 0}
        onClose={() => setMenuOpen(false)}
        onUndo={handleUndo}
        onAddNewSet={handleAddNewSet}
        onUpdateConfigLive={handleUpdateConfigLive}
        onFinishGame={handleFinishGameManually}
        onRematch={handleRematch}
        onGoToSetup={handleGoToSetup}
        onNewGameReset={handleNewGameReset}
      />
    </div>
  );
}
