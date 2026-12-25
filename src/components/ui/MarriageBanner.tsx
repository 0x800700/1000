import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { MarriageEvent } from '../../types/game';

interface MarriageBannerProps {
  marriage: MarriageEvent | null;
  onDismiss?: () => void;
}

export const MarriageBanner: React.FC<MarriageBannerProps> = ({
  marriage,
}) => {
  const marriageKey = marriage ? `${marriage.position}:${marriage.suit}:${marriage.points}` : null;

  useEffect(() => {
    if (marriageKey && marriage) {
      const colors = marriage.points >= 200
        ? ['#f59e0b', '#fbbf24', '#ef4444', '#3b82f6', '#10b981']
        : marriage.suit === '♥' || marriage.suit === '♦'
        ? ['#ef4444', '#f59e0b', '#fbbf24']
        : ['#3b82f6', '#d97706', '#f59e0b'];

      confetti({
        particleCount: marriage.points >= 200 ? 55 : 25,
        spread: marriage.points >= 200 ? 70 : 45,
        origin: { y: 0.35 },
        colors,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marriageKey]);

  if (!marriage) return null;

  const isRed = marriage.suit === '♥' || marriage.suit === '♦';
  const isAces = marriage.points >= 200 || marriage.isAces;

  return (
    <div className="absolute top-5 inset-x-0 z-50 flex justify-center pointer-events-none select-none px-3">
      <div className="animate-zoom-in">
      <div className={`relative flex items-center gap-3 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#241306]/95 via-[#341b0b]/95 to-[#241306]/95 border-2 ${isAces ? 'border-amber-300 ring-2 ring-amber-400/80 shadow-[0_0_25px_rgba(251,191,36,0.5)]' : 'border-amber-400'} shadow-[0_8px_25px_rgba(0,0,0,0.85)] shadow-amber-500/25 backdrop-blur-md`}>
        <div className={`w-8 h-8 rounded-full ${isAces ? 'bg-gradient-to-br from-amber-300 to-amber-500 ring-1 ring-white' : 'bg-gradient-to-br from-amber-400 to-amber-600'} border border-amber-200 flex items-center justify-center text-amber-950 font-bold text-sm shadow-md shrink-0`}>
          {isAces ? '🂡' : '👑'}
        </div>
        <div>
          <div className="flex items-center gap-1.5 font-serif font-bold text-xs md:text-sm text-amber-100">
            <span className="text-amber-300 font-bold">{marriage.player}:</span>
            <span>{marriage.title}</span>
            <span className={`text-base font-bold ${isRed ? 'text-rose-400' : 'text-sky-300'}`}>
              {marriage.suit}
            </span>
            {isAces && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 uppercase font-mono font-bold">
                4 Туза
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-400">
            <span className={isAces ? 'text-amber-300 font-bold' : ''}>+{marriage.points} очков</span>
            <span className="text-amber-400/80">•</span>
            <span className="text-amber-200">Козырь: {marriage.suit}</span>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
