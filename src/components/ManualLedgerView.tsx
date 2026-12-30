import React, { useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { ActiveGame } from '../types/game';
import {
  calculateManualSetBreakdown,
  formatSignedScore,
  isSimpleScoreExpression,
  parseSimpleScore,
} from '../utils/scoring';

interface ManualLedgerViewProps {
  game: ActiveGame;
  viewingSetNumber: number;
  onUpdateCell: (rowId: string, participantId: string, value: string) => void;
  onUpdateRowLabel: (rowId: string, label: string) => void;
  onAddRow: () => void;
  onDeleteRow: (rowId: string) => void;
  onAddColumnPenalty: (participantId: string) => void;
  onUpdatePenalty: (
    penaltyId: string,
    patch: { value?: string; label?: string }
  ) => void;
  onDeletePenalty: (penaltyId: string) => void;
}

export const ManualLedgerView: React.FC<ManualLedgerViewProps> = ({
  game,
  viewingSetNumber,
  onUpdateCell,
  onUpdateRowLabel,
  onAddRow,
  onDeleteRow,
  onAddColumnPenalty,
  onUpdatePenalty,
  onDeletePenalty,
}) => {
  const isPairs = game.config.mode === 'pairs';
  const participants = game.config.participants;
  const setRows = game.manualRows.filter((r) => r.setNumber === viewingSetNumber);
  const setPenalties = game.manualPenalties.filter(
    (p) => p.setNumber === viewingSetNumber
  );
  const breakdown = calculateManualSetBreakdown(game, viewingSetNumber);
  const penInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const prevPenCountRef = useRef<number>(setPenalties.length);

  React.useEffect(() => {
    if (setPenalties.length > prevPenCountRef.current) {
      const newest = setPenalties[setPenalties.length - 1];
      if (newest && penInputRefs.current[newest.id]) {
        penInputRefs.current[newest.id]?.focus();
      }
    }
    prevPenCountRef.current = setPenalties.length;
  }, [setPenalties.length, setPenalties]);

  const focusNextInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const formInputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('[data-manual-cell="true"]')
    );
    const idx = formInputs.indexOf(e.currentTarget);
    if (idx >= 0 && idx < formInputs.length - 1) {
      formInputs[idx + 1].focus();
      formInputs[idx + 1].select();
    } else {
      e.currentTarget.blur();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-2 sm:px-6 pt-3 pb-28 space-y-5">
      {/* Excel-like Score Table */}
      <section className="bg-white border border-[#D1CBC0] rounded-xl overflow-hidden">
        <div className="px-3 py-2 border-b border-[#E4E0D8] bg-[#FAF9F6] flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5C5953]">
            Set {viewingSetNumber} · Serbest Puan Tablosu
          </span>
          <span className="text-[11px] text-[#8A867E]">
            Örn: 45 · -101 · 101+25
          </span>
        </div>

        {/* Grid rows */}
        <div className="divide-y divide-[#E4E0D8]">
          {setRows.map((row, rowIdx) => (
            <div
              key={row.id}
              className={`grid items-stretch ${
                isPairs
                  ? 'grid-cols-[64px_1fr_1fr_28px] sm:grid-cols-[88px_1fr_1fr_34px]'
                  : 'grid-cols-[54px_1fr_1fr_1fr_1fr_26px] sm:grid-cols-[82px_1fr_1fr_1fr_1fr_32px]'
              } divide-x divide-[#E4E0D8] ${
                rowIdx % 2 === 1 ? 'bg-[#FAF9F6]/60' : 'bg-white'
              }`}
            >
              {/* Editable row label */}
              <div className="flex items-center px-1 sm:px-2 bg-[#FAF9F6]">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => onUpdateRowLabel(row.id, e.target.value)}
                  aria-label="Satır adı"
                  maxLength={14}
                  className="w-full bg-transparent text-xs font-medium text-[#5C5953] focus:text-[#18181B] focus:outline-none truncate py-2"
                />
              </div>

              {/* Participant score cells */}
              {participants.map((p) => {
                const rawVal = row.values[p.id] ?? '';
                const hasExpr = isSimpleScoreExpression(rawVal);
                const parsed = parseSimpleScore(rawVal);

                return (
                  <div
                    key={p.id}
                    className="relative flex flex-col justify-center min-h-[48px] focus-within:bg-[#ECF6F0]/50 transition-colors"
                  >
                    <input
                      data-manual-cell="true"
                      type="text"
                      inputMode="text"
                      enterKeyHint="next"
                      value={rawVal}
                      onChange={(e) => onUpdateCell(row.id, p.id, e.target.value)}
                      onKeyDown={focusNextInput}
                      placeholder="—"
                      aria-label={`${row.label} ${p.name}`}
                      className={`w-full h-full min-h-[48px] px-1 sm:px-2 text-center bg-transparent focus:outline-none font-semibold tabular-nums placeholder:text-[#C4BEB3] ${
                        parsed < 0 ? 'text-[#156B47]' : 'text-[#18181B]'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '16px' }}
                    />
                    {hasExpr && (
                      <span
                        className="absolute bottom-0.5 right-1 text-[10px] text-[#8A867E] pointer-events-none tabular-nums leading-none"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        ={parsed}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Delete row button */}
              <button
                type="button"
                onClick={() => onDeleteRow(row.id)}
                aria-label="Satırı sil"
                className="flex items-center justify-center text-[#C4BEB3] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {/* Inline Add Row button */}
          <button
            type="button"
            onClick={onAddRow}
            className="w-full min-h-[44px] px-3 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-[#156B47] hover:bg-[#ECF6F0]/60 transition-colors bg-[#FAF9F6]/40"
          >
            <Plus className="w-4 h-4" />
            <span>Satır Ekle</span>
          </button>
        </div>

        {/* El Toplamı sub-row */}
        <div
          className={`grid items-center border-t border-[#D1CBC0] bg-[#FAF9F6] ${
            isPairs
              ? 'grid-cols-[64px_1fr_1fr_28px] sm:grid-cols-[88px_1fr_1fr_34px]'
              : 'grid-cols-[54px_1fr_1fr_1fr_1fr_26px] sm:grid-cols-[82px_1fr_1fr_1fr_1fr_32px]'
          } divide-x divide-[#E4E0D8] text-xs`}
        >
          <div className="px-1.5 sm:px-2 py-2 font-semibold text-[#5C5953] truncate">
            El Top.
          </div>
          {participants.map((p) => (
            <div
              key={p.id}
              className="py-2 text-center font-semibold text-[#18181B] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {breakdown.scores[p.id] ?? 0}
            </div>
          ))}
          <div />
        </div>
      </section>

      {/* Tidy Column-Aligned Penalties Section */}
      <section className="bg-white border border-[#D1CBC0] rounded-xl overflow-hidden">
        <div className="px-3 py-2 border-b border-[#E4E0D8] bg-[#FEF2F2]/60 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#B91C1C]">
            Cezalar (Oyuncu / Çift Altında)
          </span>
          <span className="text-[11px] text-[#8A867E]">
            Hücreye bas, direkt yaz
          </span>
        </div>

        <div
          className={`grid ${
            isPairs ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          } divide-x divide-y sm:divide-y-0 divide-[#E4E0D8]`}
        >
          {participants.map((p) => {
            const colPenalties = setPenalties.filter(
              (item) => item.participantId === p.id
            );
            const colPenTotal = breakdown.penalties[p.id] ?? 0;

            return (
              <div key={p.id} className="flex flex-col p-2 sm:p-2.5 gap-2 min-w-0">
                <div className="flex items-center justify-between gap-1 px-1 pb-1 border-b border-[#E4E0D8]">
                  <span className="text-xs font-semibold text-[#18181B] truncate">
                    {p.name}
                  </span>
                  <span
                    className={`text-xs font-semibold tabular-nums shrink-0 ${
                      colPenTotal > 0
                        ? 'text-[#B91C1C]'
                        : colPenTotal < 0
                          ? 'text-[#156B47]'
                          : 'text-[#8A867E]'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {colPenTotal !== 0 ? formatSignedScore(colPenTotal) : '0'}
                  </span>
                </div>

                {/* Stacked inline editable penalty cells */}
                {colPenalties.length > 0 && (
                  <div className="space-y-1.5">
                    {colPenalties.map((pen) => {
                      const parsedPen = parseSimpleScore(pen.value);
                      return (
                        <div
                          key={pen.id}
                          className="flex items-center gap-1 bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg px-1.5 py-1 focus-within:border-[#B91C1C] transition-colors"
                        >
                          <input
                            ref={(el) => {
                              penInputRefs.current[pen.id] = el;
                            }}
                            data-manual-cell="true"
                            type="text"
                            inputMode="text"
                            value={pen.value}
                            onChange={(e) =>
                              onUpdatePenalty(pen.id, { value: e.target.value })
                            }
                            placeholder="101"
                            aria-label="Ceza puanı"
                            className={`w-14 shrink-0 bg-transparent font-semibold tabular-nums focus:outline-none text-center ${
                              parsedPen < 0 ? 'text-[#156B47]' : 'text-[#B91C1C]'
                            }`}
                            style={{ fontFamily: 'var(--font-mono)', fontSize: '16px' }}
                          />
                          <input
                            type="text"
                            value={pen.label}
                            onChange={(e) =>
                              onUpdatePenalty(pen.id, { label: e.target.value })
                            }
                            placeholder="not / isim"
                            aria-label="Ceza notu"
                            maxLength={18}
                            className="flex-1 min-w-0 bg-transparent text-xs text-[#5C5953] focus:text-[#18181B] focus:outline-none truncate"
                          />
                          <button
                            type="button"
                            onClick={() => onDeletePenalty(pen.id)}
                            aria-label="Cezayı sil"
                            className="p-1 text-[#C4BEB3] hover:text-[#B91C1C] shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onAddColumnPenalty(p.id)}
                  className="mt-auto min-h-[38px] w-full rounded-lg border border-dashed border-[#D1CBC0] hover:border-[#B91C1C]/60 hover:bg-[#FEF2F2]/50 text-xs font-medium text-[#B91C1C] flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ceza</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Net Summary Strip */}
      <section className="bg-white border border-[#D1CBC0] rounded-xl overflow-hidden">
        <div
          className={`grid ${isPairs ? 'grid-cols-2' : 'grid-cols-4'} divide-x divide-[#E4E0D8]`}
        >
          {participants.map((p) => {
            const elSum = breakdown.scores[p.id] ?? 0;
            const penSum = breakdown.penalties[p.id] ?? 0;
            const net = breakdown.totals[p.id] ?? 0;

            return (
              <div key={p.id} className="px-2 py-2.5 text-center">
                <div className="text-[11px] text-[#8A867E] tabular-nums">
                  {elSum} {penSum !== 0 ? (penSum > 0 ? `+ ${penSum}` : `- ${Math.abs(penSum)}`) : ''}
                </div>
                <div
                  className="text-lg font-bold text-[#18181B] tabular-nums leading-tight"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {net}
                </div>
                <div className="text-[10px] text-[#8A867E]">Net Toplam</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
