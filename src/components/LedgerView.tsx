import React from 'react';
import { Trash2, Pencil } from 'lucide-react';
import {
  ActiveGame,
  CompletedRound,
  PENALTY_SHORT_LABELS,
} from '../types/game';
import {
  formatSignedScore,
  getRoundsForSet,
  getSetStatus,
} from '../utils/scoring';

interface LedgerViewProps {
  game: ActiveGame;
  viewingSetNumber: number;
  onEditRound: (round: CompletedRound) => void;
  onRemoveCurrentPenalty: (penaltyId: string) => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  game,
  viewingSetNumber,
  onEditRound,
  onRemoveCurrentPenalty,
}) => {
  const isPairs = game.config.mode === 'pairs';
  const participants = game.config.participants;
  const isViewingActiveSet = viewingSetNumber === game.currentSet && !game.isFinished;
  const setRounds = getRoundsForSet(game, viewingSetNumber);
  const { status: setStatus, completedSet } = getSetStatus(game, viewingSetNumber);

  const participantLabelById = (id: string) =>
    participants.find((p) => p.id === id)?.name ?? '';

  /**
   * Produces a crystal-clear breakdown string explaining how the bold net score
   * was formed so users never wonder whether penalties or multipliers are already included.
   */
  const getClearBreakdown = (round: CompletedRound, participantId: string): string => {
    const entry = round.entries[participantId];
    if (!entry) return '';

    const isWinner = round.winnerId === participantId && round.finishType !== 'none';
    const roundPenalties = round.penalties.filter((p) => p.participantId === participantId);

    const parts: string[] = [];

    if (isWinner) {
      const finishLabel =
        round.finishType === 'okey'
          ? 'okey'
          : round.finishType === 'elden'
            ? 'kafa'
            : 'bitiş';
      if (entry.penaltyTotal !== 0) {
        parts.push(`${finishLabel} ${entry.baseScore}`);
      } else {
        parts.push(finishLabel);
      }
    } else {
      const mult = entry.multiplierUsed ?? (entry.isDoubleOpen ? 2 : 1);
      if (entry.didNotOpen) {
        parts.push(mult > 1 ? `açmadı ${entry.didNotOpenValue ?? 202}×${mult}` : 'açmadı');
      } else if (mult > 1 && entry.handScore !== 0) {
        parts.push(`${entry.handScore}×${mult}`);
      } else if (entry.penaltyTotal !== 0 && entry.baseScore !== 0) {
        parts.push(`el ${entry.baseScore}`);
      }
    }

    if (roundPenalties.length === 1) {
      const pen = roundPenalties[0];
      parts.push(`${formatSignedScore(pen.amount)} ${PENALTY_SHORT_LABELS[pen.category]}`);
    } else if (roundPenalties.length > 1) {
      parts.push(`${formatSignedScore(entry.penaltyTotal)} ceza`);
    }

    return parts.join(' · ');
  };

  const livePenalties = isViewingActiveSet ? game.currentPenalties : [];

  return (
    <div className="w-full max-w-4xl mx-auto pb-28 sm:pb-32">
      {/* Subtle banner when inspecting a past completed set */}
      {!isViewingActiveSet && (
        <div className="px-4 sm:px-6 py-2.5 bg-[#F3F1EC] border-b border-[#E4E0D8] flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#5C5953]">
            Set {viewingSetNumber} · {setStatus === 'completed' ? 'Tamamlandı' : 'Geçmiş kayıt'}
          </span>
          {completedSet ? (
            <span className="font-semibold text-[#156B47] truncate">
              Kazanan: {participantLabelById(completedSet.winnerId)}
            </span>
          ) : (
            <span className="text-[#8A867E]">Düzenlemek için ele dokunun</span>
          )}
        </div>
      )}

      {/* Empty state for this set */}
      {setRounds.length === 0 && livePenalties.length === 0 && (
        <div className="px-6 py-16 text-center ledger-paper-lines min-h-[280px] flex flex-col items-center justify-center">
          <p
            className="text-lg font-semibold text-[#18181B]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isViewingActiveSet ? `Set ${viewingSetNumber} hazır` : `Set ${viewingSetNumber} boş`}
          </p>
          <p className="text-sm text-[#5C5953] mt-1.5 max-w-xs leading-relaxed">
            {isViewingActiveSet ? (
              <>
                Ceza yazmak için <span className="font-medium text-[#B91C1C]">Ceza Yaz</span>, el tamamlandığında puan girmek için{' '}
                <span className="font-medium text-[#156B47]">Eli Bitir</span> butonunu kullanın.
              </>
            ) : (
              'Bu sette henüz kayıtlı el bulunmuyor.'
            )}
          </p>
        </div>
      )}

      {/* Completed rounds for viewed set */}
      {setRounds.length > 0 && (
        <div className="divide-y divide-[#E4E0D8] border-b border-[#E4E0D8] bg-[#FAF9F6]">
          {setRounds.map((round) => (
            <button
              key={round.id}
              type="button"
              onClick={() => onEditRound(round)}
              className="w-full text-left group hover:bg-white/80 active:bg-white transition-colors"
            >
              <div className="flex items-center justify-between px-3 sm:px-6 pt-2 pb-0.5">
                <span className="text-[11px] font-medium text-[#8A867E] tabular-nums">
                  {round.roundInSet}. El
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#8A867E] opacity-70 group-hover:opacity-100 transition-opacity">
                  <Pencil className="w-3 h-3" />
                  <span className="hidden sm:inline">Düzenle</span>
                </span>
              </div>

              <div
                className={`grid ${isPairs ? 'grid-cols-2' : 'grid-cols-4'} divide-x divide-[#E4E0D8]/80 pb-2.5`}
              >
                {participants.map((p) => {
                  const entry = round.entries[p.id];
                  const net = entry?.netScore ?? 0;
                  const breakdown = getClearBreakdown(round, p.id);
                  const isWinner = round.winnerId === p.id && round.finishType !== 'none';

                  return (
                    <div key={p.id} className="px-2 sm:px-4 text-center min-w-0">
                      <div
                        className={`text-base sm:text-lg font-semibold tabular-nums leading-snug ${
                          net < 0 || (isWinner && net <= 0)
                            ? 'text-[#156B47]'
                            : entry && entry.penaltyTotal > 0
                              ? 'text-[#B91C1C]'
                              : 'text-[#18181B]'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {net}
                      </div>
                      {breakdown && (
                        <div className="text-[10px] sm:text-[11px] text-[#5C5953] leading-tight mt-0.5 break-words tabular-nums">
                          {breakdown}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Current active round live penalties (only shown on live active set) */}
      {livePenalties.length > 0 && (
        <section className="px-3 sm:px-6 pt-5">
          <div className="bg-white border border-[#E4E0D8] rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#E4E0D8] flex items-center justify-between gap-2 bg-[#FEF2F2]/60">
              <h2 className="text-xs sm:text-sm font-semibold text-[#B91C1C]">
                Bu El Cezaları ({livePenalties.length})
              </h2>
              <span className="text-[11px] text-[#5C5953]">Üst toplama dahildir</span>
            </div>

            <ul className="divide-y divide-[#E4E0D8]">
              {livePenalties.map((pen) => {
                const pairLabel = participantLabelById(pen.participantId);
                return (
                  <li
                    key={pen.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#18181B] truncate">
                        {pen.memberName ? (
                          <>
                            <span>{pen.memberName}</span>
                            <span className="text-[#8A867E] font-normal text-xs">
                              {' '}
                              ({pairLabel})
                            </span>
                          </>
                        ) : (
                          pairLabel
                        )}
                      </div>
                      <div className="text-xs text-[#5C5953] truncate">
                        {PENALTY_SHORT_LABELS[pen.category]}
                        {pen.tileValue ? ` · taş ${pen.tileValue}` : ''}
                        {pen.manualOverride ? ' · manuel' : ''}
                        {pen.note ? ` · ${pen.note}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          pen.amount >= 0 ? 'text-[#B91C1C]' : 'text-[#156B47]'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatSignedScore(pen.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveCurrentPenalty(pen.id)}
                        aria-label="Cezayı sil"
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#8A867E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
};
