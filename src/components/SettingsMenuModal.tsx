import React, { useState } from 'react';
import { X, Flag, RotateCcw, Settings2, Undo2, Trash2, Plus } from 'lucide-react';
import { ActiveGame, SCORING_SYSTEM_LABELS, SET_SYSTEM_LABELS } from '../types/game';

interface SettingsMenuModalProps {
  isOpen: boolean;
  game: ActiveGame;
  canUndo: boolean;
  onClose: () => void;
  onUndo: () => void;
  onAddNewSet: () => void;
  onFinishGame: () => void;
  onRematch: () => void;
  onGoToSetup: () => void;
  onNewGameReset: () => void;
}

export const SettingsMenuModal: React.FC<SettingsMenuModalProps> = ({
  isOpen,
  game,
  canUndo,
  onClose,
  onUndo,
  onAddNewSet,
  onFinishGame,
  onRematch,
  onGoToSetup,
  onNewGameReset,
}) => {
  const [confirmAction, setConfirmAction] = useState<'rematch' | 'reset' | null>(null);

  if (!isOpen) return null;

  const closeAndReset = () => {
    setConfirmAction(null);
    onClose();
  };

  const modeSummary = `${game.config.mode === 'pairs' ? 'Eşli' : 'Tekli'} · ${
    SCORING_SYSTEM_LABELS[game.config.scoringSystem]
  } · ${SET_SYSTEM_LABELS[game.config.setSystem]}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={closeAndReset}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1CBC0]" />
        </div>

        <div className="px-5 py-3.5 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
          <div>
            <h2
              id="settings-modal-title"
              className="text-lg font-bold text-[#18181B]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Maç Özeti ve Ayarlar
            </h2>
            <p className="text-xs text-[#8A867E]">{modeSummary}</p>
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Kapat"
            className="min-w-[40px] min-h-[40px] -mr-2 rounded-lg flex items-center justify-center text-[#5C5953] hover:bg-[#F3F1EC]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 pb-safe-sheet space-y-1">
          <button
            type="button"
            onClick={() => {
              onFinishGame();
              closeAndReset();
            }}
            className="w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-left hover:bg-[#ECF6F0] transition-colors text-[#156B47] font-semibold text-sm sm:text-base"
          >
            <Flag className="w-4 h-4 shrink-0" />
            <span>Maç Özetini / Sonuçları Gör</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onAddNewSet();
              closeAndReset();
            }}
            className="w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
          >
            <Plus className="w-4 h-4 shrink-0 text-[#5C5953]" />
            <span>Yeni Set Başlat</span>
          </button>

          <button
            type="button"
            disabled={!canUndo}
            onClick={() => {
              onUndo();
              closeAndReset();
            }}
            className={`w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-left transition-colors text-sm sm:text-base ${
              canUndo
                ? 'hover:bg-[#F3F1EC] text-[#18181B] font-medium'
                : 'text-[#C4BEB3] cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-4 h-4 shrink-0" />
            <span>Son İşlemi Geri Al</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onGoToSetup();
              closeAndReset();
            }}
            className="w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
          >
            <Settings2 className="w-4 h-4 shrink-0 text-[#5C5953]" />
            <span>Kurulum Ekranı</span>
          </button>

          <div className="my-2 border-t border-[#E4E0D8]" />

          {confirmAction === 'rematch' ? (
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E4E0D8] flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#18181B]">
                Skorlar sıfırlansın mı?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E4E0D8] text-xs font-medium"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRematch();
                    closeAndReset();
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#156B47] text-white text-xs font-semibold"
                >
                  Evet
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction('rematch')}
              className="w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
            >
              <RotateCcw className="w-4 h-4 shrink-0 text-[#5C5953]" />
              <span>Aynı İsimlerle Tekrar Başla</span>
            </button>
          )}

          {confirmAction === 'reset' ? (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#B91C1C]/30 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#B91C1C]">
                Tüm oyun silinsin mi?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E4E0D8] text-xs font-medium"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNewGameReset();
                    closeAndReset();
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold"
                >
                  Sıfırla
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction('reset')}
              className="w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-left hover:bg-[#FEF2F2] transition-colors text-[#B91C1C] font-medium text-sm sm:text-base"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Yeni Oyun / Sıfırla</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
