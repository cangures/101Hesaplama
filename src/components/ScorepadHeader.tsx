import React from 'react';
import { Undo2, SlidersHorizontal } from 'lucide-react';
import {
  ActiveGame,
  LEDGER_MODE_LABELS,
  SCORING_SYSTEM_LABELS,
} from '../types/game';
import {
  calculateManualSetBreakdown,
  calculateSetTotals,
  calculateSetWins,
  formatSignedScore,
  getLeaderAndHighest,
  getParticipantLines,
  getRoundsForSet,
  getSetStatus,
  sumPenaltiesForParticipant,
} from '../utils/scoring';
import { SetSwitcherBar } from './SetSwitcherBar';

interface ScorepadHeaderProps {
  game: ActiveGame;
  viewingSetNumber: number;
  canUndo: boolean;
  onUndo: () => void;
  onOpenMenu: () => void;
  onSelectSet: (setNumber: number) => void;
  onReturnToActiveSet: () => void;
  onAddNewSet: () => void;
}

export const ScorepadHeader: React.FC<ScorepadHeaderProps> = ({
  game,
  viewingSetNumber,
  canUndo,
  onUndo,
  onOpenMenu,
  onSelectSet,
  onReturnToActiveSet,
  onAddNewSet,
}) => {
  const isManual = game.config.ledgerMode === 'manual';
  const totals = calculateSetTotals(game, viewingSetNumber);
  const manualBreakdown = isManual
    ? calculateManualSetBreakdown(game, viewingSetNumber)
    : null;
  const setWins = calculateSetWins(game);
  const roundsInViewedSet = getRoundsForSet(game, viewingSetNumber);
  const { status: viewedSetStatus } = getSetStatus(game, viewingSetNumber);
  const { leaderIds, highestIds, hasSpread } = getLeaderAndHighest(
    game.config.participants,
    totals
  );

  const isPairs = game.config.mode === 'pairs';
  const isViewingActive = viewingSetNumber === game.currentSet && !game.isFinished;
  const currentRoundDisplay =
    viewedSetStatus === 'completed'
      ? roundsInViewedSet.length
      : roundsInViewedSet.length + 1;

  const metaText = isManual
    ? LEDGER_MODE_LABELS.manual
    : `${
        game.config.roundsPerSet !== null
          ? `El ${Math.min(currentRoundDisplay, game.config.roundsPerSet)}/${game.config.roundsPerSet}`
          : `El ${currentRoundDisplay}`
      } · ${SCORING_SYSTEM_LABELS[game.config.scoringSystem]}`;

  return (
    <header className="shrink-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#D1CBC0] pt-safe">
      <div className="max-w-4xl mx-auto">
        {/* Compact top utility row */}
        <div className="px-3 sm:px-6 h-11 flex items-center justify-between gap-2 border-b border-[#E4E0D8]">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="101"
              className="w-6 h-6 rounded-md object-cover shrink-0"
            />
            <h1
              className="text-base font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              101 Yazboz
            </h1>
            <span className="text-[11px] sm:text-xs text-[#5C5953] truncate tabular-nums">
              {metaText}
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Geri al"
              title="Son işlemi geri al"
              className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center transition-colors ${
                canUndo
                  ? 'text-[#18181B] hover:bg-[#F3F1EC] active:scale-95'
                  : 'text-[#C4BEB3] cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Ayarlar ve oyun menüsü"
              title="Ayarlar / Özet"
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#18181B] hover:bg-[#F3F1EC] active:scale-95 transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal set switcher bar */}
      <SetSwitcherBar
        game={game}
        viewingSetNumber={viewingSetNumber}
        onSelectSet={onSelectSet}
        onReturnToActiveSet={onReturnToActiveSet}
        onAddNewSet={onAddNewSet}
      />

      {/* Sticky participant / pair score columns */}
      <div className="max-w-4xl mx-auto">
        <div
          className={`grid ${isPairs ? 'grid-cols-2' : 'grid-cols-4'} divide-x divide-[#E4E0D8]`}
        >
          {game.config.participants.map((p) => {
            const lines = getParticipantLines(p, game.config.mode);
            const score = totals[p.id] ?? 0;
            const isLeader = hasSpread && leaderIds.includes(p.id);
            const isHighest = hasSpread && highestIds.includes(p.id);
            const wins = setWins[p.id] ?? 0;

            const livePenalty =
              !isManual && isViewingActive
                ? sumPenaltiesForParticipant(game.currentPenalties, p.id)
                : 0;
            const manualPen = manualBreakdown?.penalties[p.id] ?? 0;

            return (
              <div
                key={p.id}
                className={`px-2 sm:px-4 py-2 sm:py-2.5 text-center transition-colors ${
                  isLeader
                    ? 'bg-[#ECF6F0]/70'
                    : isHighest
                      ? 'bg-[#FEF2F2]/60'
                      : 'bg-white'
                }`}
              >
                {isPairs && lines.length === 2 ? (
                  <div className="text-xs sm:text-sm font-semibold text-[#18181B] leading-[1.2] mb-0.5">
                    <div className="truncate">{lines[0]}</div>
                    <div className="truncate">{lines[1]}</div>
                  </div>
                ) : (
                  <div className="text-xs sm:text-sm font-semibold text-[#18181B] truncate mb-0.5">
                    {lines[0]}
                  </div>
                )}

                <div
                  className={`text-xl sm:text-2xl font-semibold tracking-tight tabular-nums leading-tight ${
                    isLeader
                      ? 'text-[#156B47]'
                      : isHighest
                        ? 'text-[#B91C1C]'
                        : 'text-[#18181B]'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {score}
                </div>

                {/* Clear, unambiguous breakdown note */}
                <div className="min-h-[14px] mt-0.5 flex flex-wrap items-center justify-center gap-x-1 text-[10px] leading-tight">
                  {isLeader && (
                    <span className="font-medium text-[#156B47]">
                      {viewedSetStatus === 'completed' ? 'Kazandı' : 'Lider'}
                    </span>
                  )}
                  {isHighest && (
                    <span className="font-medium text-[#B91C1C]">Yüksek</span>
                  )}
                  {livePenalty !== 0 && (
                    <span className="text-[#B91C1C] tabular-nums">
                      · {formatSignedScore(livePenalty)} dahil
                    </span>
                  )}
                  {isManual && manualPen !== 0 && (
                    <span className="text-[#5C5953] tabular-nums">
                      · ceza {formatSignedScore(manualPen)}
                    </span>
                  )}
                  {game.completedSets.length > 0 && (
                    <span className="text-[#8A867E] tabular-nums">
                      · {wins} set
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
};
