import React from 'react';
import { ArrowUpRight, XCircle, TrendingUp } from 'lucide-react';
import { BiddingState } from '../../types/game';

interface BiddingControlsProps {
  bidding: BiddingState;
  onPlaceBid: (bid: number) => void;
  onPass: () => void;
  isPlayerTurn: boolean;
  activeBidderName: string;
  isPlayerOnBarrel?: boolean;
  isBlocked?: boolean;
}

export const BiddingControls: React.FC<BiddingControlsProps> = ({
  bidding,
  onPlaceBid,
  onPass,
  isPlayerTurn,
  activeBidderName,
  isPlayerOnBarrel,
  isBlocked = false,
}) => {
  const nextMinBid =
    isPlayerOnBarrel && bidding.currentBid < 120
      ? 120
      : bidding.currentBid + 5;
  const canRaise = nextMinBid <= 300;

  return (
    <div className="absolute bottom-44 sm:bottom-56 md:bottom-[268px] lg:bottom-[278px] inset-x-0 z-40 flex justify-center pointer-events-none px-3">
      <div className="flex items-center gap-3 sm:gap-6 py-2.5 sm:py-3.5 px-4 sm:px-7 rounded-3xl bg-[#18110b]/95 backdrop-blur-xl border-2 border-amber-500/70 shadow-[0_20px_45px_rgba(0,0,0,0.95)] pointer-events-auto animate-slide-up max-w-[95vw]">
      {/* Статус текущей ставки */}
      <div className="flex items-center gap-2 sm:gap-3.5 border-r-2 border-amber-800/70 pr-3 sm:pr-6">
        <TrendingUp className="w-5 h-5 sm:w-7 sm:h-7 text-amber-400 shrink-0" />
        <span className="text-base sm:text-xl md:text-2xl text-amber-200/90 font-serif font-bold whitespace-nowrap">
          Торги:
        </span>
        <span className="px-3 sm:px-4 py-1 rounded-xl bg-black/80 border-2 border-amber-500/50 text-amber-300 font-mono font-black text-xl sm:text-2xl md:text-3xl min-w-[64px] sm:min-w-[76px] text-center shadow-inner tracking-wider">
          {bidding.currentBid}
        </span>
      </div>

      {isBlocked ? (
        <div className="flex items-center gap-2 text-sm sm:text-base text-amber-200/90 font-serif italic pr-2">
          <span>Проверка сдачи...</span>
        </div>
      ) : isPlayerTurn ? (
        <div className="flex items-center gap-2.5 sm:gap-4">
          <button
            onClick={onPass}
            className="flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-2xl bg-rose-950/85 hover:bg-rose-900 active:scale-95 text-rose-100 border-2 border-rose-500/70 font-serif text-base sm:text-lg md:text-xl font-bold tracking-wide transition-all shadow-lg shadow-rose-950/50 cursor-pointer"
          >
            <XCircle className="w-5 h-5 sm:w-6 sm:h-6 text-rose-400" />
            <span>Пас</span>
          </button>

          {canRaise && (
            <button
              onClick={() => onPlaceBid(nextMinBid)}
              className="flex items-center gap-2 px-5 sm:px-7 py-2 sm:py-2.5 rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-700 hover:from-emerald-600 hover:to-emerald-500 active:scale-95 text-emerald-50 border-2 border-emerald-400 font-serif text-lg sm:text-xl md:text-2xl font-black tracking-wide transition-all shadow-xl shadow-emerald-950/60 cursor-pointer"
              title={isPlayerOnBarrel && nextMinBid === 120 ? 'На бочке: ставка 120 для победы' : `Повысить ставку до ${nextMinBid}`}
            >
              <ArrowUpRight className="w-5 h-5 sm:w-7 sm:h-7 text-emerald-300 stroke-[2.5]" />
              <span>{nextMinBid}</span>
              {isPlayerOnBarrel && nextMinBid === 120 && (
                <span className="text-xs bg-amber-950/90 text-amber-300 border border-amber-500/50 px-1.5 py-0.5 rounded ml-1 font-sans">
                  🪵 Бочка
                </span>
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 text-base sm:text-lg md:text-xl text-amber-200/90 font-serif italic pr-2">
          <span className="w-3.5 h-3.5 rounded-full bg-amber-400 animate-ping" />
          <span>
            {activeBidderName} думает...
          </span>
        </div>
      )}
      </div>
    </div>
  );
};
