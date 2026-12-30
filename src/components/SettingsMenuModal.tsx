import React, { useState } from 'react';
import {
  X,
  Flag,
  RotateCcw,
  Settings2,
  Undo2,
  Trash2,
  Plus,
  Table2,
  ClipboardCheck,
  Pencil,
  Download,
} from 'lucide-react';
import {
  ActiveGame,
  GameConfig,
  LEDGER_MODE_LABELS,
  LedgerMode,
  SCORING_SYSTEM_LABELS,
  SET_SYSTEM_LABELS,
  ScoringSystem,
} from '../types/game';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsMenuModalProps {
  isOpen: boolean;
  game: ActiveGame;
  canUndo: boolean;
  onClose: () => void;
  onUndo: () => void;
  onAddNewSet: () => void;
  onUpdateConfigLive: (patch: Partial<GameConfig>) => void;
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
  onUpdateConfigLive,
  onFinishGame,
  onRematch,
  onGoToSetup,
  onNewGameReset,
}) => {
  const [confirmAction, setConfirmAction] = useState<'rematch' | 'reset' | null>(null);
  const [editingNames, setEditingNames] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [draftNames, setDraftNames] = useState<string[]>([]);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!isOpen) return null;

  const closeAndReset = () => {
    setConfirmAction(null);
    setEditingNames(false);
    setShowIOSGuide(false);
    onClose();
  };

  const openNameEditor = () => {
    if (game.config.mode === 'pairs') {
      const flat: string[] = [];
      game.config.participants.forEach((p, idx) => {
        flat.push(p.members?.[0] ?? `Oyuncu ${idx * 2 + 1}`);
        flat.push(p.members?.[1] ?? `Oyuncu ${idx * 2 + 2}`);
      });
      setDraftNames(flat);
    } else {
      setDraftNames(game.config.participants.map((p) => p.name));
    }
    setEditingNames(true);
  };

  const saveNameEdits = () => {
    if (game.config.mode === 'pairs') {
      const updatedParticipants = game.config.participants.map((p, idx) => {
        const m1 = draftNames[idx * 2]?.trim() || `Oyuncu ${idx * 2 + 1}`;
        const m2 = draftNames[idx * 2 + 1]?.trim() || `Oyuncu ${idx * 2 + 2}`;
        return { ...p, members: [m1, m2] as [string, string], name: `${m1} / ${m2}` };
      });
      onUpdateConfigLive({ participants: updatedParticipants });
    } else {
      const updatedParticipants = game.config.participants.map((p, idx) => ({
        ...p,
        name: draftNames[idx]?.trim() || `Oyuncu ${idx + 1}`,
      }));
      onUpdateConfigLive({ participants: updatedParticipants });
    }
    setEditingNames(false);
  };

  const switchLedgerMode = (ledgerMode: LedgerMode) => {
    if (ledgerMode === game.config.ledgerMode) return;
    onUpdateConfigLive({ ledgerMode });
    closeAndReset();
  };

  const toggleScoringSystem = () => {
    const next: ScoringSystem =
      game.config.scoringSystem === 'klasik' ? 'bizim' : 'klasik';
    onUpdateConfigLive({ scoringSystem: next });
  };

  const modeSummary = `${LEDGER_MODE_LABELS[game.config.ledgerMode]} · ${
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
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden animate-sheet-up"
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

        <div className="overflow-y-auto p-3.5 pb-safe-sheet space-y-2">
          {/* Quick mid-game Ledger Mode switch */}
          <div className="p-2 bg-[#F3F1EC] rounded-xl grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => switchLedgerMode('guided')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                game.config.ledgerMode === 'guided'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#5C5953] hover:text-[#18181B]'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Rehberli</span>
            </button>
            <button
              type="button"
              onClick={() => switchLedgerMode('manual')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                game.config.ledgerMode === 'manual'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#5C5953] hover:text-[#18181B]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Serbest Defter</span>
            </button>
          </div>

          {/* Inline player name editor */}
          {editingNames ? (
            <div className="p-3 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] space-y-2.5">
              <p className="text-xs font-semibold text-[#5C5953]">Oyuncu isimlerini düzenle</p>
              <div className="grid grid-cols-2 gap-2">
                {draftNames.map((name, i) => (
                  <input
                    key={i}
                    type="text"
                    value={name}
                    onChange={(e) => {
                      const next = [...draftNames];
                      next[i] = e.target.value;
                      setDraftNames(next);
                    }}
                    placeholder={`Oyuncu ${i + 1}`}
                    maxLength={20}
                    className="h-10 px-2.5 rounded-lg border border-[#D1CBC0] bg-white text-sm font-medium focus:outline-none focus:border-[#156B47]"
                    style={{ fontSize: '16px' }}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNames(false)}
                  className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E4E0D8] text-xs font-medium"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={saveNameEdits}
                  className="min-h-[36px] px-3.5 rounded-lg bg-[#156B47] text-white text-xs font-semibold"
                >
                  Kaydet
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onFinishGame();
                  closeAndReset();
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#ECF6F0] transition-colors text-[#156B47] font-semibold text-sm sm:text-base"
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
                className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
              >
                <Plus className="w-4 h-4 shrink-0 text-[#5C5953]" />
                <span>Yeni Set Başlat</span>
              </button>

              <button
                type="button"
                onClick={openNameEditor}
                className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
              >
                <Pencil className="w-4 h-4 shrink-0 text-[#5C5953]" />
                <span>Oyuncu İsimlerini Düzenle</span>
              </button>

              <button
                type="button"
                onClick={toggleScoringSystem}
                className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
              >
                <span className="flex items-center gap-3">
                  <Settings2 className="w-4 h-4 shrink-0 text-[#5C5953]" />
                  <span>Puanlama Sistemi</span>
                </span>
                <span className="text-xs text-[#156B47] font-semibold">
                  {SCORING_SYSTEM_LABELS[game.config.scoringSystem]}
                </span>
              </button>

              <button
                type="button"
                disabled={!canUndo}
                onClick={() => {
                  onUndo();
                  closeAndReset();
                }}
                className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left transition-colors text-sm sm:text-base ${
                  canUndo
                    ? 'hover:bg-[#F3F1EC] text-[#18181B] font-medium'
                    : 'text-[#C4BEB3] cursor-not-allowed'
                }`}
              >
                <Undo2 className="w-4 h-4 shrink-0" />
                <span>Son İşlemi Geri Al</span>
              </button>

              {!isInstalled && (isInstallable || isIOS) && (
                <button
                  type="button"
                  onClick={() => (isInstallable ? install() : setShowIOSGuide((v) => !v))}
                  className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
                >
                  <Download className="w-4 h-4 shrink-0 text-[#5C5953]" />
                  <span>Uygulamayı Ana Ekrana Ekle</span>
                </button>
              )}

              {showIOSGuide && (
                <div className="mx-3 p-3 rounded-xl bg-[#FAF9F6] border border-[#E4E0D8] text-xs text-[#5C5953] leading-relaxed">
                  Safari alt menüsünden <strong>Paylaş</strong> &rarr; <strong>Ana Ekrana Ekle</strong> seçeneğine dokunun.
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onGoToSetup();
                  closeAndReset();
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#5C5953] font-medium text-sm sm:text-base"
              >
                <Settings2 className="w-4 h-4 shrink-0" />
                <span>Kurulum Ekranı</span>
              </button>
            </div>
          )}

          <div className="my-1 border-t border-[#E4E0D8]" />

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
              className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#F3F1EC] transition-colors text-[#18181B] font-medium text-sm sm:text-base"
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
              className="w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-left hover:bg-[#FEF2F2] transition-colors text-[#B91C1C] font-medium text-sm sm:text-base"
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
