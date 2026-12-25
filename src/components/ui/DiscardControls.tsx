import React from 'react';
import { Send, Plus, Minus, Check, Scroll, ArrowLeftRight } from 'lucide-react';
import { Card } from '../../types/game';

const RANK_RU: Record<string, string> = {
  '9': '9',
  '10': '10',
  J: 'В',
  Q: 'Д',
  K: 'К',
  A: 'Т',
};

function formatCardShort(card: Card): string {
  return `${RANK_RU[card.rank] || card.rank}${card.suit}`;
}

interface DiscardControlsProps {
  selectedCount: number;
  selectedCards?: Card[];
  minBid: number;
  finalBid: number;
  onAdjustBid: (newBid: number) => void;
  onSwapTargets?: () => void;
  onConfirmDiscard: () => void;
  onConcede?: () => void;
  isPlayerWinner: boolean;
  winnerName: string;
  leftPlayerName: string;
  rightPlayerName: string;
  isPlayerOnBarrel?: boolean;
}

export const DiscardControls: React.FC<DiscardControlsProps> = ({
  selectedCount,
  selectedCards = [],
  minBid,
  finalBid,
  onAdjustBid,
  onSwapTargets,
  onConfirmDiscard,
  onConcede,
  isPlayerWinner,
  winnerName,
  leftPlayerName,
  rightPlayerName,
  isPlayerOnBarrel,
}) => {
  if (!isPlayerWinner) {
    return (
      <div className="absolute bottom-44 sm:bottom-56 md:bottom-[268px] lg:bottom-[280px] inset-x-0 z-40 flex justify-center pointer-events-none px-3">
        <div className="px-6 py-2.5 rounded-2xl bg-[#18110b]/95 backdrop-blur-xl border border-amber-500/50 shadow-2xl text-center animate-fade-in max-w-[92vw]">
          <div className="text-xs text-amber-400 font-semibold uppercase tracking-wider">
            Победитель торгов: {winnerName}
          </div>
          <div className="text-sm text-gray-200 mt-1 italic">
            {winnerName} забрал прикуп и сносит по 1 карте соперникам...
          </div>
        </div>
      </div>
    );
  }

  const effectiveMinBid = isPlayerOnBarrel ? Math.max(minBid, 120) : minBid;
  const canConfirm = selectedCount === 2;
  const leftCard = selectedCards[0];
  const rightCard = selectedCards[1];

  return (
    <div className="absolute bottom-44 sm:bottom-56 md:bottom-[268px] lg:bottom-[280px] inset-x-0 z-40 flex justify-center pointer-events-none px-3">
      <div className="flex items-center gap-2.5 pointer-events-auto animate-slide-up max-w-[96vw]">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-3 sm:gap-4 p-3 px-4 sm:px-6 rounded-2xl bg-[#1b140f]/95 backdrop-blur-xl border-2 border-amber-500/60 shadow-2xl shadow-black/90">
          {/* Повышение заказа */}
          <div className="flex items-center gap-2 border-r border-amber-900/60 pr-4">
            <span className="text-xs text-amber-200/80 font-serif font-semibold">Ваш заказ:</span>
            <button
              onClick={() => onAdjustBid(Math.max(effectiveMinBid, finalBid - 5))}
              disabled={finalBid <= effectiveMinBid}
              className="w-7 h-7 rounded-lg bg-black/50 border border-amber-600/40 text-amber-300 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-amber-950 active:scale-95"
              title={finalBid <= effectiveMinBid && isPlayerOnBarrel ? 'На бочке нельзя заказать меньше 120' : undefined}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-3 py-0.5 rounded-lg bg-black/70 border border-amber-400/50 font-mono font-bold text-amber-300 text-base min-w-[50px] text-center shadow-inner flex items-center justify-center gap-1">
              {finalBid}
              {isPlayerOnBarrel && (
                <span className="text-[10px]" title="На бочке: победный заказ от 120">🪵</span>
              )}
            </span>
            <button
              onClick={() => onAdjustBid(Math.min(300, finalBid + 5))}
              disabled={finalBid >= 300}
              className="w-7 h-7 rounded-lg bg-black/50 border border-amber-600/40 text-amber-300 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-amber-950 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Статус выбора карт и кнопка смены адресатов */}
          <div className="text-left">
            <div className="text-xs font-serif font-bold text-amber-100 flex items-center gap-2">
              <span>Выберите 2 карты для сноса</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                  canConfirm
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }`}
              >
                {selectedCount}/2
              </span>
            </div>

            {canConfirm && leftCard && rightCard && onSwapTargets ? (
              <button
                type="button"
                onClick={onSwapTargets}
                className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-black/60 hover:bg-amber-950/80 border border-amber-500/50 text-[11px] text-amber-200 transition-all active:scale-95 cursor-pointer"
                title={`Нажмите, чтобы поменять местами карты для «${leftPlayerName}» и «${rightPlayerName}»`}
              >
                <span>
                  {leftPlayerName}: <b className={leftCard.isRed ? 'text-rose-400' : 'text-amber-100'}>{formatCardShort(leftCard)}</b>
                </span>
                <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {rightPlayerName}: <b className={rightCard.isRed ? 'text-rose-400' : 'text-amber-100'}>{formatCardShort(rightCard)}</b>
                </span>
              </button>
            ) : (
              <div className="text-[11px] text-gray-400">
                1-я карта → {leftPlayerName}, 2-я → {rightPlayerName}
              </div>
            )}
          </div>

          {onConcede && (
            <button
              onClick={onConcede}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-serif text-xs font-bold uppercase tracking-wider bg-rose-950/70 hover:bg-rose-900/90 text-rose-200 border border-rose-500/60 shadow-lg active:scale-95 transition-all cursor-pointer"
              title="Отказаться от игры (штраф на сумму заказа, соперникам по +60 очков)"
            >
              <Scroll className="w-3.5 h-3.5 text-rose-300" />
              <span>Расписать</span>
            </button>
          )}

          <button
            onClick={onConfirmDiscard}
            disabled={!canConfirm}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-serif text-xs font-bold uppercase tracking-wider transition-all shadow-xl active:scale-95 ${
              canConfirm
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white border border-emerald-300 shadow-emerald-950/60 cursor-pointer animate-pulse'
                : 'bg-gray-800/60 text-gray-500 border border-gray-700/50 cursor-not-allowed opacity-60'
            }`}
          >
            {canConfirm ? <Check className="w-4 h-4 text-white" /> : <Send className="w-4 h-4 text-gray-500" />}
            <span>Раздать и начать</span>
          </button>
        </div>
      </div>
    </div>
  );
};
