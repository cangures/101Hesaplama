import React, { useEffect, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import {
  ActiveGame,
  CompletedRound,
  FINISH_TYPE_LABELS,
  FinishType,
  PENALTY_SHORT_LABELS,
  PenaltyEntry,
} from '../types/game';
import {
  RoundDraftInput,
  computeRoundEntry,
  createId,
  formatSignedScore,
  getDefaultFinishBonus,
  getRoundsInCurrentSet,
  parseSimpleScore,
  sumPenaltiesForParticipant,
} from '../utils/scoring';

interface RoundModalProps {
  isOpen: boolean;
  game: ActiveGame;
  editingRound: CompletedRound | null;
  onClose: () => void;
  onSaveNewRound: (round: CompletedRound) => void;
  onUpdateRound: (round: CompletedRound) => void;
  onDeleteRound: (roundId: string) => void;
}

interface ParticipantFormState {
  inputValue: string;
  didNotOpen: boolean;
  didNotOpenValue: 202 | 404;
  isDoubleOpen: boolean;
}

export const RoundModal: React.FC<RoundModalProps> = ({
  isOpen,
  game,
  editingRound,
  onClose,
  onSaveNewRound,
  onUpdateRound,
  onDeleteRound,
}) => {
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [finishType, setFinishType] = useState<FinishType>('normal');
  const [finishBonusInput, setFinishBonusInput] = useState<string>('0');
  const [doubleOthers, setDoubleOthers] = useState<boolean>(false);
  const [drafts, setDrafts] = useState<Record<string, ParticipantFormState>>({});
  const [roundPenalties, setRoundPenalties] = useState<PenaltyEntry[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isBizim = game.config.scoringSystem === 'bizim';
  const finishBonus = parseSimpleScore(finishBonusInput);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmDelete(false);

    if (editingRound) {
      setWinnerId(editingRound.winnerId);
      setFinishType(editingRound.finishType);
      setFinishBonusInput(String(editingRound.finishBonus));
      setDoubleOthers(editingRound.doubleOthersApplied);
      setRoundPenalties([...editingRound.penalties]);

      const nextDrafts: Record<string, ParticipantFormState> = {};
      for (const p of game.config.participants) {
        const existing = editingRound.entries[p.id];
        nextDrafts[p.id] = {
          inputValue:
            existing && !existing.didNotOpen && existing.handScore !== 0
              ? String(existing.handScore)
              : '',
          didNotOpen: existing?.didNotOpen ?? false,
          didNotOpenValue: existing?.didNotOpenValue ?? 202,
          isDoubleOpen: existing?.isDoubleOpen ?? false,
        };
      }
      setDrafts(nextDrafts);
    } else {
      setWinnerId(game.config.participants[0]?.id ?? null);
      setFinishType('normal');
      setFinishBonusInput(
        String(getDefaultFinishBonus(game.config.scoringSystem, 'normal'))
      );
      setDoubleOthers(false);
      setRoundPenalties([...game.currentPenalties]);

      const nextDrafts: Record<string, ParticipantFormState> = {};
      for (const p of game.config.participants) {
        nextDrafts[p.id] = {
          inputValue: '',
          didNotOpen: false,
          didNotOpenValue: 202,
          isDoubleOpen: false,
        };
      }
      setDrafts(nextDrafts);
    }
  }, [
    isOpen,
    editingRound,
    game.config.participants,
    game.config.scoringSystem,
    game.currentPenalties,
  ]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingRound);
  const show404Option =
    game.config.gameType === 'katlamali' || game.config.rules.doubleOpenPenalty;

  const handleSelectFinishType = (type: FinishType) => {
    setFinishType(type);
    if (type === 'none') {
      setWinnerId(null);
      setFinishBonusInput('0');
      setDoubleOthers(false);
    } else {
      if (!winnerId) {
        setWinnerId(game.config.participants[0]?.id ?? null);
      }
      setFinishBonusInput(
        String(getDefaultFinishBonus(game.config.scoringSystem, type))
      );
      if (type === 'normal') {
        setDoubleOthers(false);
      } else if (type === 'okey') {
        setDoubleOthers(game.config.rules.okeyFinishDouble);
      } else if (type === 'elden') {
        setDoubleOthers(game.config.rules.eldenFinishDouble);
      }
    }
  };

  const handleSelectWinner = (id: string | null) => {
    setWinnerId(id);
    if (id === null) {
      setFinishType('none');
      setFinishBonusInput('0');
      setDoubleOthers(false);
    } else if (finishType === 'none') {
      setFinishType('normal');
      setFinishBonusInput(
        String(getDefaultFinishBonus(game.config.scoringSystem, 'normal'))
      );
    }
  };

  const updateDraft = (
    participantId: string,
    patch: Partial<ParticipantFormState>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [participantId]: {
        ...(prev[participantId] ?? {
          inputValue: '',
          didNotOpen: false,
          didNotOpenValue: 202,
          isDoubleOpen: false,
        }),
        ...patch,
      },
    }));
  };

  const toggleDidNotOpen = (participantId: string, val: 202 | 404) => {
    const current = drafts[participantId];
    if (current?.didNotOpen && current.didNotOpenValue === val) {
      updateDraft(participantId, { didNotOpen: false, inputValue: '' });
    } else {
      updateDraft(participantId, {
        didNotOpen: true,
        didNotOpenValue: val,
        inputValue: '',
      });
    }
  };

  const getComputedEntry = (participantId: string) => {
    const form = drafts[participantId] ?? {
      inputValue: '',
      didNotOpen: false,
      didNotOpenValue: 202 as const,
      isDoubleOpen: false,
    };
    const numericHand = parseSimpleScore(form.inputValue);
    const draftInput: RoundDraftInput = {
      handScore: numericHand,
      didNotOpen: form.didNotOpen,
      didNotOpenValue: form.didNotOpen ? form.didNotOpenValue : null,
      isDoubleOpen: form.isDoubleOpen,
    };
    return computeRoundEntry(
      participantId,
      draftInput,
      winnerId,
      finishType,
      finishBonus,
      doubleOthers,
      roundPenalties
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const entries: CompletedRound['entries'] = {};
    for (const p of game.config.participants) {
      entries[p.id] = getComputedEntry(p.id);
    }

    if (editingRound) {
      onUpdateRound({
        ...editingRound,
        winnerId: finishType === 'none' ? null : winnerId,
        finishType,
        finishBonus: finishType === 'none' ? 0 : finishBonus,
        doubleOthersApplied:
          finishType !== 'none' && finishType !== 'normal' ? doubleOthers : false,
        entries,
        penalties: roundPenalties,
      });
    } else {
      const roundsInSet = getRoundsInCurrentSet(game);
      onSaveNewRound({
        id: createId('rnd'),
        setNumber: game.currentSet,
        roundInSet: roundsInSet.length + 1,
        globalRoundNumber: game.rounds.length + 1,
        winnerId: finishType === 'none' ? null : winnerId,
        finishType,
        finishBonus: finishType === 'none' ? 0 : finishBonus,
        doubleOthersApplied:
          finishType !== 'none' && finishType !== 'normal' ? doubleOthers : false,
        entries,
        penalties: roundPenalties,
        completedAt: Date.now(),
      });
    }

    onClose();
  };

  const roundsInActiveSet = getRoundsInCurrentSet(game);
  const roundLabel = editingRound
    ? `Set ${editingRound.setNumber} · ${editingRound.roundInSet}. Eli Düzenle`
    : `Set ${game.currentSet} · ${roundsInActiveSet.length + 1}. Eli Bitir`;

  const finishBonusChoices = [0, -101, -202];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="round-modal-title"
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[93dvh] flex flex-col animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1CBC0]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
          <div>
            <h2
              id="round-modal-title"
              className="text-lg font-bold text-[#18181B]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {roundLabel}
            </h2>
            <p className="text-[11px] text-[#8A867E]">
              {isBizim ? 'Bizim Sistem · Eksi düşmez (0 puan)' : 'Klasik Sistem'} · Serbest +/- girişi açık
            </p>
          </div>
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
          id="round-form"
          onSubmit={handleSave}
          className="overflow-y-auto px-5 py-4 space-y-5 flex-1"
        >
          {/* 1. Finish type */}
          <div>
            <p className="text-xs font-semibold text-[#5C5953] mb-2">Bitiş türü</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(['normal', 'okey', 'elden', 'none'] as FinishType[]).map((ft) => {
                const active = finishType === ft;
                return (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => handleSelectFinishType(ft)}
                    className={`min-h-[44px] px-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#156B47] bg-[#156B47] text-white'
                        : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#D1CBC0]'
                    }`}
                  >
                    {FINISH_TYPE_LABELS[ft]}
                  </button>
                );
              })}
            </div>

            {finishType !== 'none' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#E4E0D8]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-[#5C5953]">Bitiş:</span>
                  {finishBonusChoices.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFinishBonusInput(String(val))}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                        finishBonus === val
                          ? 'border-[#156B47] bg-[#ECF6F0] text-[#156B47]'
                          : 'border-[#E4E0D8] bg-white text-[#5C5953]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                  {/* Custom free-form finish bonus */}
                  <input
                    type="text"
                    inputMode="text"
                    value={finishBonusInput}
                    onChange={(e) => setFinishBonusInput(e.target.value)}
                    aria-label="Özel bitiş puanı"
                    placeholder="özel"
                    className="w-16 h-[34px] px-2 rounded-lg border border-[#D1CBC0] bg-white text-xs font-semibold text-center tabular-nums focus:outline-none focus:border-[#156B47]"
                    style={{ fontFamily: 'var(--font-mono)', fontSize: '16px' }}
                  />
                </div>

                {(finishType === 'okey' || finishType === 'elden') && (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B] cursor-pointer select-none min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={doubleOthers}
                      onChange={(e) => setDoubleOthers(e.target.checked)}
                      className="w-4 h-4 accent-[#156B47] rounded"
                    />
                    <span>Diğerlerine x2</span>
                  </label>
                )}
              </div>
            )}
          </div>

          {/* 2. Who finished */}
          {finishType !== 'none' && (
            <div>
              <p className="text-xs font-semibold text-[#5C5953] mb-2">Kim bitti?</p>
              <div
                className={`grid ${
                  game.config.mode === 'pairs' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
                } gap-2`}
              >
                {game.config.participants.map((p) => {
                  const active = winnerId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectWinner(p.id)}
                      className={`min-h-[46px] px-3 rounded-xl border text-sm font-semibold truncate transition-colors ${
                        active
                          ? 'border-[#156B47] bg-[#ECF6F0] text-[#156B47]'
                          : 'border-[#E4E0D8] bg-white text-[#18181B] hover:border-[#D1CBC0]'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Hand score inputs */}
          <div className="space-y-3 border-t border-[#E4E0D8] pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#5C5953]">Elde kalan sayılar</p>
              <span className="text-[11px] text-[#8A867E]">Örn: 45 · -50 · 45+12</span>
            </div>

            {game.config.participants.map((p) => {
              const isWinner = finishType !== 'none' && winnerId === p.id;
              const form = drafts[p.id] ?? {
                inputValue: '',
                didNotOpen: false,
                didNotOpenValue: 202 as const,
                isDoubleOpen: false,
              };
              const computed = getComputedEntry(p.id);
              const penaltyTotal = sumPenaltiesForParticipant(roundPenalties, p.id);
              const mult = computed.multiplierUsed ?? 1;

              // Crystal-clear formula breakdown string
              const formulaText = isWinner
                ? penaltyTotal !== 0
                  ? `${finishBonus} ${penaltyTotal > 0 ? '+' : '-'} ${Math.abs(penaltyTotal)} ceza = ${computed.netScore}`
                  : `Bitiş: ${finishBonus}`
                : mult > 1 || penaltyTotal !== 0
                  ? `${form.didNotOpen ? form.didNotOpenValue : computed.handScore}${
                      mult > 1 ? ` × ${mult}` : ''
                    }${
                      penaltyTotal !== 0
                        ? ` ${penaltyTotal > 0 ? '+' : '-'} ${Math.abs(penaltyTotal)} ceza`
                        : ''
                    } = ${computed.netScore}`
                  : '';

              return (
                <div
                  key={p.id}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    isWinner
                      ? 'border-[#156B47]/40 bg-[#ECF6F0]/40'
                      : 'border-[#E4E0D8] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <span className="text-sm sm:text-base font-semibold text-[#18181B]">
                        {p.name}
                      </span>
                      {isWinner && (
                        <span className="ml-2 text-xs font-medium text-[#156B47]">
                          Bitti
                        </span>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-base font-semibold tabular-nums ${
                          computed.netScore < 0 || (isWinner && computed.netScore <= 0)
                            ? 'text-[#156B47]'
                            : penaltyTotal > 0
                              ? 'text-[#B91C1C]'
                              : 'text-[#18181B]'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {computed.netScore}
                      </span>
                      <span className="block text-[10px] text-[#8A867E]">Bu el toplam</span>
                    </div>
                  </div>

                  {!isWinner ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="text"
                          value={
                            form.didNotOpen ? String(form.didNotOpenValue) : form.inputValue
                          }
                          onChange={(e) =>
                            updateDraft(p.id, {
                              inputValue: e.target.value,
                              didNotOpen: false,
                            })
                          }
                          placeholder="0"
                          aria-label={`${p.name} elde kalan sayı`}
                          className="flex-1 min-w-0 h-12 px-3 rounded-xl border border-[#D1CBC0] bg-[#FAF9F6] focus:bg-white focus:border-[#156B47] focus:outline-none text-lg font-semibold tabular-nums text-[#18181B]"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        />

                        <button
                          type="button"
                          onClick={() => toggleDidNotOpen(p.id, 202)}
                          className={`min-h-[48px] px-3 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                            form.didNotOpen && form.didNotOpenValue === 202
                              ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                              : 'border-[#E4E0D8] bg-[#FAF9F6] text-[#18181B] hover:border-[#B91C1C]/60'
                          }`}
                        >
                          Açmadı 202
                        </button>

                        {show404Option && (
                          <button
                            type="button"
                            onClick={() => toggleDidNotOpen(p.id, 404)}
                            className={`min-h-[48px] px-3 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                              form.didNotOpen && form.didNotOpenValue === 404
                                ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                                : 'border-[#E4E0D8] bg-[#FAF9F6] text-[#18181B] hover:border-[#B91C1C]/60'
                            }`}
                          >
                            404
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <label className="inline-flex items-center gap-2 text-[#5C5953] font-medium cursor-pointer select-none min-h-[32px]">
                          <input
                            type="checkbox"
                            checked={form.isDoubleOpen}
                            onChange={(e) =>
                              updateDraft(p.id, { isDoubleOpen: e.target.checked })
                            }
                            className="w-4 h-4 accent-[#18181B] rounded"
                          />
                          <span>Çiftle kaldı (x2)</span>
                        </label>

                        {formulaText && (
                          <span
                            className="text-[11px] font-medium text-[#5C5953] tabular-nums"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {formulaText}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      className="text-xs text-[#5C5953] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {formulaText}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Penalties attached to this round when editing */}
          {isEditing && roundPenalties.length > 0 && (
            <div className="border-t border-[#E4E0D8] pt-4">
              <p className="text-xs font-semibold text-[#5C5953] mb-2">
                Bu eldeki cezalar ({roundPenalties.length})
              </p>
              <ul className="divide-y divide-[#E4E0D8] border border-[#E4E0D8] rounded-xl overflow-hidden">
                {roundPenalties.map((pen) => {
                  const pName =
                    game.config.participants.find((p) => p.id === pen.participantId)
                      ?.name ?? '';
                  return (
                    <li
                      key={pen.id}
                      className="px-3 py-2 flex items-center justify-between gap-2 bg-[#FAF9F6] text-xs"
                    >
                      <span className="truncate text-[#18181B]">
                        <span className="font-medium">{pen.memberName || pName}</span>{' '}
                        · {PENALTY_SHORT_LABELS[pen.category]}
                        {pen.tileValue ? ` (taş ${pen.tileValue})` : ''}
                        {pen.note ? ` · ${pen.note}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="font-semibold text-[#B91C1C] tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {formatSignedScore(pen.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRoundPenalties((prev) =>
                              prev.filter((item) => item.id !== pen.id)
                            )
                          }
                          aria-label="Cezayı kaldır"
                          className="p-1.5 text-[#8A867E] hover:text-[#B91C1C] rounded-md"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Delete round action when editing */}
          {isEditing && editingRound && (
            <div className="pt-2 border-t border-[#E4E0D8]">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-sm font-medium text-[#B91C1C] hover:underline py-2"
                >
                  Bu eli defterden sil
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#FEF2F2] border border-[#B91C1C]/30">
                  <span className="text-xs font-medium text-[#B91C1C]">
                    Bu el kalıcı olarak silinsin mi?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E4E0D8] text-xs font-medium text-[#18181B]"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteRound(editingRound.id);
                        onClose();
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#B91C1C] text-xs font-semibold text-white"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>

        {/* Pinned submit footer */}
        <div className="px-5 pt-3 border-t border-[#E4E0D8] bg-white pb-safe-sheet">
          <button
            type="submit"
            form="round-form"
            className="w-full min-h-[52px] rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-base font-semibold active:scale-[0.99] transition-all"
          >
            {isEditing ? 'Değişiklikleri Kaydet' : 'Kaydet ve Sonraki Ele Geç'}
          </button>
        </div>
      </div>
    </div>
  );
};
