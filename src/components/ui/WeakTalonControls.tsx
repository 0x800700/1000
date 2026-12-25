import React from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { WeakTalonChoice } from '../../types/game';

interface WeakTalonControlsProps {
  choice: WeakTalonChoice;
  onPlay: () => void;
  onRedeal: () => void;
}

export const WeakTalonControls: React.FC<WeakTalonControlsProps> = ({
  choice,
  onPlay,
  onRedeal,
}) => {
  const pointsWord =
    choice.points === 1
      ? 'очко'
      : choice.points >= 2 && choice.points <= 4
      ? 'очка'
      : 'очков';

  return (
    <div className="absolute bottom-44 sm:bottom-56 md:bottom-[268px] lg:bottom-[280px] inset-x-0 z-40 flex justify-center pointer-events-none px-3">
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-3 sm:gap-4 p-2.5 px-4 sm:px-5 rounded-2xl bg-[#18110b]/95 backdrop-blur-xl border-2 border-amber-500/70 shadow-[0_15px_35px_rgba(0,0,0,0.9)] pointer-events-auto animate-slide-up max-w-[94vw]">
      {/* Информация о прикупе */}
      <div className="flex items-center gap-3 border-r border-amber-900/60 pr-4">
        <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-base shadow-inner shrink-0">
          🃏
        </div>
        <div className="text-left whitespace-nowrap">
          <div className="text-xs font-serif font-bold text-amber-300/90 flex items-center gap-1.5">
            <span>В прикупе всего</span>
            <span className="px-1.5 py-0.5 bg-black/70 border border-amber-500/50 rounded font-mono font-black text-amber-300 text-xs">
              {choice.points}
            </span>
            <span>{pointsWord}</span>
          </div>
          <div className="text-sm font-serif font-bold text-white tracking-wide">
            Играть или не играть?
          </div>
        </div>
      </div>

      {/* Кнопки действий */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onPlay}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 text-white font-serif text-xs font-bold uppercase tracking-wider border border-emerald-300 shadow-lg shadow-emerald-950/60 transition-all active:scale-95 cursor-pointer"
          title="Забрать 3 карты прикупа в руку и продолжить розыгрыш"
        >
          <Play className="w-3.5 h-3.5 text-emerald-100 fill-emerald-100" />
          <span>Играть</span>
        </button>

        <button
          onClick={onRedeal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-800 to-rose-700 hover:from-rose-700 text-rose-100 font-serif text-xs font-bold uppercase tracking-wider border border-rose-400 shadow-lg shadow-rose-950/60 transition-all active:scale-95 cursor-pointer"
          title="Законная пересдача без штрафов из-за слабого прикупа (≤ 9 очков)"
        >
          <RotateCcw className="w-3.5 h-3.5 text-rose-200" />
          <span>Не играть (пересдать)</span>
        </button>
      </div>
      </div>
    </div>
  );
};
