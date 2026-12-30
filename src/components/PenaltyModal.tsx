import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ActiveGame,
  PENALTY_CATEGORY_LABELS,
  PenaltyCategory,
  PenaltyEntry,
} from '../types/game';
import {
  calculateYandanPenalty,
  createId,
  formatSignedScore,
  getParticipantLines,
} from '../utils/scoring';

interface PenaltyModalProps {
  isOpen: boolean;
  game: ActiveGame;
  onClose: () => void;
  onAddPenalty: (penalty: PenaltyEntry) => void;
}

const PENALTY_PRESETS: {
  category: PenaltyCategory;
  defaultAmount: number;
  subtitle: string;
}[] = [
  { category: 'islek', defaultAmount: 101, subtitle: '+101' },
  { category: 'yandan_normal', defaultAmount: 70, subtitle: 'N × 10' },
  { category: 'yandan_cift', defaultAmount: 140, subtitle: 'N × 20' },
  { category: 'sure_hata', defaultAmount: 101, subtitle: '+101' },
  { category: 'cift_okey', defaultAmount: 101, subtitle: '101 / 202' },
  { category: 'ozel', defaultAmount: 101, subtitle: 'notlu' },
];

const QUICK_TILES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

export const PenaltyModal: React.FC<PenaltyModalProps> = ({
  isOpen,
  game,
  onClose,
  onAddPenalty,
}) => {
  const [participantId, setParticipantId] = useState(
    game.config.participants[0]?.id ?? ''
  );
  const [memberName, setMemberName] = useState<string>('');
  const [category, setCategory] = useState<PenaltyCategory>('islek');
  const [tileValueInput, setTileValueInput] = useState('7');
  const [manualOverride, setManualOverride] = useState(false);
  const [amountInput, setAmountInput] = useState('101');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const first = game.config.participants[0];
    setParticipantId(first?.id ?? '');
    if (game.config.mode === 'pairs' && first?.members) {
      setMemberName(first.members[0] || '');
    } else {
      setMemberName('');
    }
    setCategory('islek');
    setTileValueInput('7');
    setManualOverride(false);
    setAmountInput('101');
    setNote('');
  }, [isOpen, game.config.mode, game.config.participants]);

  if (!isOpen) return null;

  const isYandan = category === 'yandan_normal' || category === 'yandan_cift';
  const parsedTile = parseInt(tileValueInput, 10);
  const validTile = Number.isFinite(parsedTile) && parsedTile >= 1;
  const autoYandanAmount = validTile
    ? calculateYandanPenalty(category, parsedTile)
    : 0;

  const effectiveAmount = isYandan && !manualOverride
    ? autoYandanAmount
    : parseInt(amountInput, 10);
  const validAmount = Number.isFinite(effectiveAmount) && effectiveAmount !== 0;

  const handleSelectCategory = (cat: PenaltyCategory, defaultAmt: number) => {
    setCategory(cat);
    setManualOverride(false);
    if (cat === 'yandan_normal' || cat === 'yandan_cift') {
      const tileNum = parseInt(tileValueInput, 10);
      const safeTile = Number.isFinite(tileNum) && tileNum >= 1 ? tileNum : 7;
      setTileValueInput(String(safeTile));
      setAmountInput(String(calculateYandanPenalty(cat, safeTile)));
    } else {
      setAmountInput(String(defaultAmt));
    }
  };

  const handleTileChange = (val: string) => {
    setTileValueInput(val);
    const num = parseInt(val, 10);
    if (Number.isFinite(num) && num >= 1 && !manualOverride) {
      setAmountInput(String(calculateYandanPenalty(category, num)));
    }
  };

  const adjustAmount = (delta: number) => {
    const current = parseInt(amountInput, 10);
    const base = Number.isFinite(current) ? current : 0;
    setAmountInput(String(base + delta));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantId || !validAmount) return;

    onAddPenalty({
      id: createId('pen'),
      participantId,
      memberName: game.config.mode === 'pairs' && memberName ? memberName : undefined,
      category,
      tileValue: isYandan && validTile ? parsedTile : undefined,
      manualOverride: isYandan ? manualOverride : undefined,
      amount: effectiveAmount,
      note: note.trim() || undefined,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="penalty-modal-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle (mobile) */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1CBC0]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
          <h2
            id="penalty-modal-title"
            className="text-lg font-bold text-[#18181B]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Ceza Yaz
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-w-[40px] min-h-[40px] -mr-2 rounded-lg flex items-center justify-center text-[#5C5953] hover:bg-[#F3F1EC]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          id="penalty-form"
          onSubmit={handleSubmit}
          className="overflow-y-auto px-5 py-4 space-y-5 flex-1"
        >
          {/* 1. Specific player selection (all 4 players selectable in both Eşli and Tekli) */}
          <div>
            <p className="text-xs font-semibold text-[#5C5953] mb-2">
              {game.config.mode === 'pairs'
                ? 'Hangi oyuncu ceza yedi? (çiftine yazılır)'
                : 'Kime yazılacak?'}
            </p>

            {game.config.mode === 'pairs' ? (
              <div className="grid grid-cols-2 gap-2.5">
                {game.config.participants.map((pair, pairIdx) => {
                  const lines = getParticipantLines(pair, 'pairs');
                  return (
                    <div
                      key={pair.id}
                      className="p-2 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] space-y-1.5"
                    >
                      <div className="text-[10px] font-medium text-[#8A867E] px-1">
                        {pairIdx + 1}. Çift
                      </div>
                      {lines.map((playerName) => {
                        const active =
                          participantId === pair.id && memberName === playerName;
                        return (
                          <button
                            key={playerName}
                            type="button"
                            onClick={() => {
                              setParticipantId(pair.id);
                              setMemberName(playerName);
                            }}
                            className={`w-full min-h-[42px] px-2.5 rounded-lg border text-sm font-semibold truncate transition-colors ${
                              active
                                ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                                : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#D1CBC0]'
                            }`}
                          >
                            {playerName}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {game.config.participants.map((p) => {
                  const active = participantId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setParticipantId(p.id);
                        setMemberName('');
                      }}
                      className={`min-h-[46px] px-2.5 rounded-xl border text-sm font-semibold truncate transition-colors ${
                        active
                          ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                          : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#D1CBC0]'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Penalty category presets */}
          <div>
            <p className="text-xs font-semibold text-[#5C5953] mb-2">Ceza türü</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PENALTY_PRESETS.map((preset) => {
                const active = category === preset.category;
                return (
                  <button
                    key={preset.category}
                    type="button"
                    onClick={() =>
                      handleSelectCategory(preset.category, preset.defaultAmount)
                    }
                    className={`text-left px-3 py-2.5 rounded-xl border transition-colors min-h-[56px] ${
                      active
                        ? 'border-[#18181B] bg-[#18181B] text-white'
                        : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#D1CBC0]'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-semibold leading-tight">
                      {PENALTY_CATEGORY_LABELS[preset.category]}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 tabular-nums ${
                        active ? 'text-white/75' : 'text-[#8A867E]'
                      }`}
                    >
                      {preset.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Yandan tile value calculator */}
          {isYandan && (
            <div className="p-3.5 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="yandan-tile-input"
                  className="text-xs font-semibold text-[#5C5953]"
                >
                  Yandan alınan taş sayısı (N)
                </label>
                <span className="text-xs font-semibold text-[#B91C1C] tabular-nums">
                  {category === 'yandan_cift' ? 'N × 20' : 'N × 10'} ={' '}
                  {formatSignedScore(autoYandanAmount)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="yandan-tile-input"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="13"
                  value={tileValueInput}
                  onChange={(e) => handleTileChange(e.target.value)}
                  className="w-24 h-12 px-3 rounded-xl border border-[#D1CBC0] bg-white focus:border-[#B91C1C] focus:outline-none text-xl font-semibold text-center tabular-nums text-[#18181B]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />

                <label className="flex-1 inline-flex items-center justify-end gap-2 text-xs font-medium text-[#5C5953] cursor-pointer select-none min-h-[40px]">
                  <input
                    type="checkbox"
                    checked={manualOverride}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setManualOverride(next);
                      if (next) {
                        setAmountInput(String(autoYandanAmount));
                      }
                    }}
                    className="w-4 h-4 accent-[#18181B] rounded"
                  />
                  <span>Manuel değiştir</span>
                </label>
              </div>

              {/* Quick 1-13 tile buttons */}
              <div className="grid grid-cols-7 gap-1">
                {QUICK_TILES.map((n) => {
                  const selected = parsedTile === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleTileChange(String(n))}
                      className={`min-h-[36px] rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                        selected
                          ? 'bg-[#18181B] border-[#18181B] text-white'
                          : 'bg-white border-[#E4E0D8] text-[#18181B] hover:border-[#D1CBC0]'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Final penalty amount & quick adjust */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="penalty-amount" className="text-xs font-semibold text-[#5C5953]">
                {isYandan && !manualOverride ? 'Hesaplanan ceza' : 'Ceza puanı'}
              </label>
              {validAmount && (
                <span
                  className={`text-sm font-semibold tabular-nums ${
                    effectiveAmount >= 0 ? 'text-[#B91C1C]' : 'text-[#156B47]'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {formatSignedScore(effectiveAmount)} puan
                </span>
              )}
            </div>

            <input
              id="penalty-amount"
              type="number"
              inputMode="numeric"
              disabled={isYandan && !manualOverride}
              value={isYandan && !manualOverride ? String(autoYandanAmount) : amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="101"
              className={`w-full h-14 px-4 rounded-xl border text-2xl font-semibold text-center tabular-nums transition-colors ${
                isYandan && !manualOverride
                  ? 'border-[#E4E0D8] bg-[#F3F1EC] text-[#18181B] cursor-not-allowed'
                  : 'border-[#D1CBC0] bg-[#FAF9F6] focus:bg-white focus:border-[#B91C1C] focus:outline-none text-[#18181B]'
              }`}
              style={{ fontFamily: 'var(--font-mono)' }}
            />

            {(!isYandan || manualOverride) && (
              <div className="grid grid-cols-4 gap-2 mt-2.5">
                {category === 'cift_okey' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setAmountInput('101')}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-sm font-medium tabular-nums"
                    >
                      101
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmountInput('202')}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-sm font-medium tabular-nums"
                    >
                      202
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmountInput('404')}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-sm font-medium tabular-nums"
                    >
                      404
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmountInput('-101')}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#ECF6F0] text-sm font-medium text-[#156B47] tabular-nums"
                    >
                      -101
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => adjustAmount(50)}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-sm font-medium tabular-nums"
                    >
                      +50
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustAmount(101)}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-sm font-medium tabular-nums"
                    >
                      +101
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmountInput('202')}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#F3F1EC] text-sm font-medium tabular-nums"
                    >
                      = 202
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmountInput('-101')}
                      className="min-h-[42px] rounded-lg border border-[#E4E0D8] bg-white hover:bg-[#ECF6F0] text-sm font-medium text-[#156B47] tabular-nums"
                    >
                      -101
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 5. Optional note */}
          <div>
            <label htmlFor="penalty-note" className="block text-xs font-semibold text-[#5C5953] mb-1.5">
              Kısa not (isteğe bağlı)
            </label>
            <input
              id="penalty-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn: Okey'i yere attı"
              maxLength={40}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] focus:bg-white focus:border-[#18181B] focus:outline-none text-base text-[#18181B]"
            />
          </div>
        </form>

        {/* Pinned footer submit */}
        <div className="px-5 pt-3 border-t border-[#E4E0D8] bg-white pb-safe-sheet">
          <button
            type="submit"
            form="penalty-form"
            disabled={!validAmount}
            className={`w-full min-h-[52px] rounded-xl text-base font-semibold transition-colors ${
              validAmount
                ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white active:scale-[0.99]'
                : 'bg-[#E4E0D8] text-[#8A867E] cursor-not-allowed'
            }`}
          >
            {validAmount
              ? `Cezayı Ekle (${formatSignedScore(effectiveAmount)})`
              : 'Cezayı Ekle'}
          </button>
        </div>
      </div>
    </div>
  );
};
