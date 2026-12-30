import React from 'react';
import { RotateCcw, ArrowLeft, PlusCircle, Trophy, ArrowRight } from 'lucide-react';
import { ActiveGame, CompletedSet } from '../types/game';
import {
  computeGameStats,
  formatSignedScore,
} from '../utils/scoring';

interface ResultsScreenProps {
  game: ActiveGame;
  mode: 'set_summary' | 'results';
  lastCompletedSet?: CompletedSet | null;
  onContinueNextSet: () => void;
  onOpenSetInLedger: (setNumber: number) => void;
  onBackToLedger: () => void;
  onRematch: () => void;
  onNewGame: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  game,
  mode,
  lastCompletedSet,
  onContinueNextSet,
  onOpenSetInLedger,
  onBackToLedger,
  onRematch,
  onNewGame,
}) => {
  const { rankings, mostPenalized, mostFinishes, highestSingleRound } =
    computeGameStats(game);

  const participantNameById = (id: string) =>
    game.config.participants.find((p) => p.id === id)?.name ?? '';

  const isSetBreak = mode === 'set_summary' && Boolean(lastCompletedSet);
  const winnerId = isSetBreak
    ? lastCompletedSet!.winnerId
    : game.matchWinnerId ?? rankings[0]?.participantId;
  const winnerName = winnerId ? participantNameById(winnerId) : '';

  const displayRankings = isSetBreak
    ? [...game.config.participants]
        .map((p) => ({
          id: p.id,
          name: p.name,
          score: lastCompletedSet!.scores[p.id] ?? 0,
          setWins: game.completedSets.filter((s) => s.winnerId === p.id).length,
        }))
        .sort((a, b) => a.score - b.score)
    : null;

  return (
    <div className="min-h-dvh bg-[#FAF9F6] text-[#18181B] flex flex-col">
      <header className="border-b border-[#E4E0D8] bg-[#FAF9F6] pt-safe">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <h1
            className="text-lg font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            101 Yazboz
          </h1>
          <span className="text-xs sm:text-sm text-[#8A867E]">
            {isSetBreak ? `${lastCompletedSet!.setNumber}. Set Sonucu` : 'Maç Sonucu'}
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-12 space-y-6">
        {/* Winner banner */}
        <section className="bg-white border border-[#E4E0D8] rounded-2xl p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#ECF6F0] text-[#156B47] flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-6 h-6" />
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#156B47]">
            {isSetBreak
              ? `${lastCompletedSet!.setNumber}. Set Kazananı`
              : 'Kazanan'}
          </p>
          <h2
            className="text-2xl sm:text-4xl font-bold tracking-tight text-[#18181B] mt-1"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {winnerName}
          </h2>
          <p className="text-sm text-[#5C5953] mt-2 tabular-nums">
            {isSetBreak
              ? `${lastCompletedSet!.roundsPlayed} el tamamlandı · ${lastCompletedSet!.scores[winnerId!] ?? 0} puan`
              : `${game.rounds.length} el oynandı · En düşük puan kazandı`}
          </p>
        </section>

        {/* Rankings table */}
        <section className="bg-white border border-[#E4E0D8] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E0D8]">
            <h3
              className="text-base font-semibold text-[#18181B]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Sıralama
            </h3>
          </div>

          {isSetBreak && displayRankings ? (
            <div className="divide-y divide-[#E4E0D8]">
              {displayRankings.map((row, idx) => (
                <div
                  key={row.id}
                  className={`px-5 py-3.5 flex items-center justify-between gap-4 ${
                    idx === 0 ? 'bg-[#ECF6F0]/40' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="text-sm font-medium text-[#8A867E] w-5 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-[#18181B] truncate">
                        {row.name}
                      </div>
                      <div className="text-xs text-[#5C5953] tabular-nums">
                        Toplam Set: {row.setWins}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-xl font-semibold tabular-nums ${
                      idx === 0 ? 'text-[#156B47]' : 'text-[#18181B]'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {row.score}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E0D8] text-xs font-medium text-[#8A867E]">
                    <th className="py-2.5 pl-5 pr-2">Sıra</th>
                    <th className="py-2.5 px-2">İsim</th>
                    {game.completedSets.length > 0 && (
                      <th className="py-2.5 px-2 text-right">Set</th>
                    )}
                    <th className="py-2.5 px-2 text-right">Bitiş</th>
                    <th className="py-2.5 px-2 text-right">Ceza</th>
                    <th className="py-2.5 pl-2 pr-5 text-right">Toplam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E0D8]">
                  {rankings.map((row, idx) => (
                    <tr
                      key={row.participantId}
                      className={idx === 0 ? 'bg-[#ECF6F0]/40' : ''}
                    >
                      <td
                        className="py-3.5 pl-5 pr-2 text-sm text-[#8A867E] tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {idx + 1}.
                      </td>
                      <td className="py-3.5 px-2 text-sm sm:text-base font-semibold text-[#18181B] max-w-[160px] truncate">
                        {row.name}
                      </td>
                      {game.completedSets.length > 0 && (
                        <td
                          className="py-3.5 px-2 text-right text-sm text-[#18181B] tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {row.setWins}
                        </td>
                      )}
                      <td
                        className="py-3.5 px-2 text-right text-sm text-[#5C5953] tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {row.finishCount}
                      </td>
                      <td
                        className="py-3.5 px-2 text-right text-sm text-[#B91C1C] tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {row.totalPenalties !== 0 ? formatSignedScore(row.totalPenalties) : '0'}
                      </td>
                      <td
                        className={`py-3.5 pl-2 pr-5 text-right text-lg font-semibold tabular-nums ${
                          idx === 0 ? 'text-[#156B47]' : 'text-[#18181B]'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {row.totalScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Clickable Set History */}
        {!isSetBreak && game.completedSets.length > 0 && (
          <section className="bg-white border border-[#E4E0D8] rounded-2xl p-5">
            <h3
              className="text-base font-semibold text-[#18181B] mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Set Geçmişi
            </h3>
            <div className="divide-y divide-[#E4E0D8] text-sm">
              {game.completedSets.map((s) => (
                <button
                  key={s.setNumber}
                  type="button"
                  onClick={() => onOpenSetInLedger(s.setNumber)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#FAF9F6] px-2 -mx-2 rounded-lg transition-colors"
                >
                  <span className="text-[#5C5953] tabular-nums">
                    Set {s.setNumber} · {s.roundsPlayed} el
                  </span>
                  <span className="font-medium text-[#156B47] truncate">
                    {participantNameById(s.winnerId)} ({s.scores[s.winnerId] ?? 0})
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Fun mini statistics */}
        {!isSetBreak && (mostPenalized || mostFinishes || highestSingleRound) && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {mostFinishes && (
              <div className="bg-white border border-[#E4E0D8] rounded-2xl p-4">
                <p className="text-xs text-[#8A867E]">En Çok Biten</p>
                <p className="text-base font-semibold text-[#18181B] mt-1 truncate">
                  {mostFinishes.name}
                </p>
                <p className="text-xs text-[#156B47] mt-0.5 tabular-nums">
                  {mostFinishes.finishCount} bitiş
                  {mostFinishes.specialFinishCount > 0
                    ? ` · ${mostFinishes.specialFinishCount} özel`
                    : ''}
                </p>
              </div>
            )}

            {mostPenalized && (
              <div className="bg-white border border-[#E4E0D8] rounded-2xl p-4">
                <p className="text-xs text-[#8A867E]">En Çok Ceza Yiyen</p>
                <p className="text-base font-semibold text-[#18181B] mt-1 truncate">
                  {mostPenalized.name}
                </p>
                <p className="text-xs text-[#B91C1C] mt-0.5 tabular-nums">
                  +{mostPenalized.totalPenalties} puan · {mostPenalized.penaltyCount} ceza
                </p>
              </div>
            )}

            {highestSingleRound && (
              <div className="bg-white border border-[#E4E0D8] rounded-2xl p-4">
                <p className="text-xs text-[#8A867E]">En Yüksek Tek El</p>
                <p className="text-base font-semibold text-[#18181B] mt-1 truncate">
                  {highestSingleRound.name}
                </p>
                <p className="text-xs text-[#5C5953] mt-0.5 tabular-nums">
                  {highestSingleRound.score} puan · {highestSingleRound.roundNumber}. el
                </p>
              </div>
            )}
          </section>
        )}

        {/* Actions */}
        <section className="flex flex-col sm:flex-row gap-2.5 pt-2">
          {isSetBreak ? (
            <>
              <button
                type="button"
                onClick={onContinueNextSet}
                className="flex-1 min-h-[52px] px-5 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-base font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Set {game.currentSet}'e Başla</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onBackToLedger}
                className="min-h-[52px] px-5 rounded-xl border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-[#18181B] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Deftere Dön</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onRematch}
                className="flex-1 min-h-[52px] px-5 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Aynı İsimlerle Tekrar Oyna</span>
              </button>
              <button
                type="button"
                onClick={onNewGame}
                className="min-h-[52px] px-5 rounded-xl border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-[#18181B] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Yeni Oyun</span>
              </button>
              <button
                type="button"
                onClick={onBackToLedger}
                className="min-h-[52px] px-5 rounded-xl border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-[#5C5953] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Deftere Dön</span>
              </button>
            </>
          )}
        </section>
      </main>
    </div>
  );
};
