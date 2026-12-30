import React from 'react';
import { Plus, RotateCcw, Trophy } from 'lucide-react';
import { ActiveGame } from '../types/game';
import {
  getAllSetNumbers,
  getMaxSetsCount,
  getSetStatus,
} from '../utils/scoring';

interface SetSwitcherBarProps {
  game: ActiveGame;
  viewingSetNumber: number;
  onSelectSet: (setNumber: number) => void;
  onReturnToActiveSet: () => void;
  onAddNewSet: () => void;
}

export const SetSwitcherBar: React.FC<SetSwitcherBarProps> = ({
  game,
  viewingSetNumber,
  onSelectSet,
  onReturnToActiveSet,
  onAddNewSet,
}) => {
  const setNumbers = getAllSetNumbers(game);
  const isViewingNonActive = viewingSetNumber !== game.currentSet;
  const maxAllowedSets =
    game.config.roundsPerSet === null
      ? Infinity
      : game.config.setSystem === 'single'
        ? Infinity
        : getMaxSetsCount(game.config.setSystem);

  const canCreateNewSet =
    setNumbers.length < maxAllowedSets ||
    game.config.roundsPerSet === null;

  const participantShortWinner = (winnerId: string) => {
    const p = game.config.participants.find((item) => item.id === winnerId);
    if (!p) return '';
    if (game.config.mode === 'pairs' && p.members) {
      return p.members[0].slice(0, 6);
    }
    return p.name.slice(0, 8);
  };

  return (
    <div className="bg-[#FAF9F6] border-b border-[#E4E0D8]">
      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-2">
        <div
          className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label="Set seçimi"
        >
          {setNumbers.map((setNum) => {
            const isSelected = viewingSetNumber === setNum;
            const { status, completedSet } = getSetStatus(game, setNum);

            return (
              <button
                key={setNum}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectSet(setNum)}
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  isSelected
                    ? 'bg-[#18181B] border-[#18181B] text-white'
                    : status === 'active'
                      ? 'bg-[#ECF6F0] border-[#156B47]/40 text-[#156B47] hover:border-[#156B47]'
                      : 'bg-white border-[#E4E0D8] text-[#5C5953] hover:border-[#D1CBC0] hover:text-[#18181B]'
                }`}
              >
                <span className="font-semibold">Set {setNum}</span>
                {status === 'active' && (
                  <span
                    className={`text-[10px] ${
                      isSelected ? 'text-white/80' : 'text-[#156B47]'
                    }`}
                  >
                    Aktif
                  </span>
                )}
                {status === 'completed' && completedSet && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] ${
                      isSelected ? 'text-white/80' : 'text-[#8A867E]'
                    }`}
                  >
                    <Trophy className="w-2.5 h-2.5" />
                    <span>{participantShortWinner(completedSet.winnerId)}</span>
                  </span>
                )}
              </button>
            );
          })}

          {canCreateNewSet && (
            <button
              type="button"
              onClick={onAddNewSet}
              className="min-h-[38px] px-2.5 rounded-lg border border-dashed border-[#D1CBC0] bg-transparent hover:bg-white text-xs font-medium text-[#5C5953] hover:text-[#18181B] flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Set</span>
            </button>
          )}
        </div>

        {isViewingNonActive && !game.isFinished && (
          <button
            type="button"
            onClick={onReturnToActiveSet}
            className="min-h-[38px] px-2.5 sm:px-3 rounded-lg bg-[#156B47] hover:bg-[#0F5336] text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Aktif Sete Dön</span>
            <span className="sm:hidden">Set {game.currentSet}</span>
          </button>
        )}
      </div>
    </div>
  );
};
