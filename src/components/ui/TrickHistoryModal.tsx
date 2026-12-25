import React, { useState, useEffect } from 'react';
import { X, Layers, Award, Sparkles, Calendar } from 'lucide-react';
import { CompletedTrick, Player, PlayerPosition } from '../../types/game';

interface TrickHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  tricks: CompletedTrick[];
  players: Record<PlayerPosition, Player>;
  allTricksByRound?: Record<number, CompletedTrick[]>;
  currentRound?: number;
}

export const TrickHistoryModal: React.FC<TrickHistoryModalProps> = ({
  isOpen,
  onClose,
  tricks,
  players,
  allTricksByRound = {},
  currentRound = 1,
}) => {
  // Определяем доступные раунды
  const roundKeys = Object.keys(allTricksByRound)
    .map(Number)
    .filter((k) => (allTricksByRound[k]?.length || 0) > 0);

  const availableRounds = Array.from(new Set([...roundKeys, currentRound])).sort((a, b) => a - b);

  // Выбранный раунд для просмотра
  const [selectedRound, setSelectedRound] = useState<number>(currentRound);

  // При открытии или изменении текущего раунда: если в текущем раунде 0 взяток, но есть предыдущий — показываем предыдущий
  useEffect(() => {
    if (isOpen) {
      if (tricks.length > 0 || !allTricksByRound[currentRound - 1]) {
        setSelectedRound(currentRound);
      } else if (allTricksByRound[currentRound - 1]?.length > 0) {
        setSelectedRound(currentRound - 1);
      } else {
        setSelectedRound(currentRound);
      }
    }
  }, [isOpen, currentRound, tricks.length, allTricksByRound]);

  if (!isOpen) return null;

  // Получаем список взяток для выбранного раунда
  const displayedTricks =
    selectedRound === currentRound
      ? (allTricksByRound[selectedRound] && allTricksByRound[selectedRound].length > 0
          ? allTricksByRound[selectedRound]
          : tricks)
      : (allTricksByRound[selectedRound] || []);

  const totalPoints = displayedTricks.reduce((sum, t) => sum + t.points, 0);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-gradient-to-b from-[#24150b] via-[#1a0f08] to-[#120a05] border-2 border-amber-500/70 rounded-3xl shadow-2xl shadow-black/95 overflow-hidden"
      >
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-900/60 bg-[#160d07]/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 border border-amber-300 flex items-center justify-center text-amber-950 font-bold shadow-md">
              <Layers className="w-5 h-5 text-amber-950" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-bold text-amber-100 flex items-center gap-2">
                <span>История взяток</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  Раунд {selectedRound}
                </span>
              </h3>
              <p className="text-xs text-amber-300/70 font-serif">
                Сыграно {displayedTricks.length} из 8 взяток (всего {totalPoints} очков)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 border border-amber-600/40 text-amber-300 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Переключатель вкладок раундов, если сыграно более 1 раунда */}
        {availableRounds.length > 1 && (
          <div className="flex items-center gap-2 px-6 py-2.5 bg-black/60 border-b border-amber-900/40 overflow-x-auto custom-scrollbar">
            <span className="text-xs text-amber-400/80 font-serif font-semibold mr-1 flex items-center gap-1 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-amber-400" /> Раунды:
            </span>
            {availableRounds.map((r) => {
              const rTricks = r === currentRound && tricks.length > 0 ? tricks : (allTricksByRound[r] || []);
              const isSelected = selectedRound === r;
              return (
                <button
                  key={r}
                  onClick={() => setSelectedRound(r)}
                  className={`px-3 py-1 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-amber-950 shadow-md shadow-amber-900/60 ring-1 ring-amber-300'
                      : 'bg-black/40 hover:bg-black/70 text-amber-200/80 border border-amber-900/40'
                  }`}
                >
                  Раунд {r} {r === currentRound ? '(текущий)' : ''} — {rTricks.length}/8
                </button>
              );
            })}
          </div>
        )}

        {/* Список взяток со скроллом */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 custom-scrollbar">
          {displayedTricks.length === 0 ? (
            <div className="text-center py-12 text-amber-200/60 font-serif">
              <Layers className="w-12 h-12 mx-auto mb-3 opacity-30 text-amber-400" />
              <p className="text-sm">В этом раунде ещё не сыграно ни одной взятки.</p>
              <p className="text-xs text-gray-500 mt-1">
                Карты появятся здесь сразу после завершения розыгрыша первой взятки.
              </p>
            </div>
          ) : (
            displayedTricks.map((trick) => {
              return (
                <div
                  key={trick.trickNumber}
                  className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/30 via-black/40 to-amber-950/30 border border-amber-600/30 shadow-lg relative overflow-hidden"
                >
                  {/* Заголовок взятки */}
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-amber-900/40 text-xs font-serif">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 font-mono font-bold text-amber-300">
                        Взятка #{trick.trickNumber}
                      </span>
                      {trick.activeTrump && (
                        <span className="flex items-center gap-1 text-amber-300/80">
                          <Sparkles className="w-3 h-3 text-amber-400" />
                          <span>Козырь: {trick.activeTrump}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400 font-bold font-mono text-sm">
                        +{trick.points} очков
                      </span>
                      <span className="text-amber-300/40">•</span>
                      <span className="flex items-center gap-1 text-amber-200 font-semibold">
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        <span>Взял: <b className="text-amber-100">{players[trick.winnerPos]?.name || trick.winnerName}</b></span>
                      </span>
                    </div>
                  </div>

                  {/* 3 карты взятки */}
                  <div className="grid grid-cols-3 gap-3">
                    {trick.cards.map((entry) => {
                      const isWinner = entry.isWinningCard;
                      const displayName = players[entry.playerId]?.name || entry.playerName;

                      return (
                        <div
                          key={entry.card.id}
                          className={`relative flex flex-col items-center p-2 rounded-xl border transition-all ${
                            isWinner
                              ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.25)] ring-1 ring-amber-400'
                              : 'bg-black/30 border-white/10'
                          }`}
                        >
                          {/* Имя игрока */}
                          <div className="text-[11px] font-serif font-semibold text-gray-300 mb-1 flex items-center gap-1">
                            <span>{displayName}</span>
                            {isWinner && <span className="text-amber-400">👑</span>}
                          </div>

                          {/* Карта */}
                          <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-lg overflow-hidden border border-black/80 shadow-md relative">
                            <img
                              src={entry.card.image}
                              alt={entry.card.rankName}
                              className="w-full h-full object-cover"
                            />
                            {/* Очки карты */}
                            <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono font-bold text-amber-300">
                              {entry.card.points}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Подвал */}
        <div className="px-6 py-3 border-t border-amber-900/60 bg-[#160d07]/90 text-center">
          <button
            onClick={onClose}
            className="px-6 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-500 text-amber-950 font-serif font-bold text-xs uppercase tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
