import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Card, GamePhase, OpponentTalonState, TrickAnimationState, TrickCard } from '../../types/game';

interface CenterTableAreaProps {
  gamePhase: GamePhase;
  trickCards: TrickCard[];
  trickAnimation?: TrickAnimationState | null;
  talon: Card[];
  talonRevealed: boolean;
  opponentTalonState?: OpponentTalonState | null;
  opponentWinnerName?: string;
  onConfirmOpponentTalon?: () => void;
}

export const CenterTableArea: React.FC<CenterTableAreaProps> = ({
  gamePhase,
  trickCards,
  trickAnimation,
  talon,
  talonRevealed,
  opponentTalonState,
  opponentWinnerName,
  onConfirmOpponentTalon,
}) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none -translate-y-16 md:-translate-y-20">
      {gamePhase === 'playing' && trickCards.length > 0 ? (
        <div className="relative w-[340px] sm:w-[480px] h-[260px] sm:h-[320px] flex items-center justify-center pointer-events-auto">
          {trickCards.map((trick, idx) => {
            const isWinnerCard = trickAnimation?.winningCardId === trick.card.id;
            const isStageWinnerRevealed = trickAnimation?.stage === 'winner_revealed';
            const isStageCollecting = trickAnimation?.stage === 'collecting';
            const winnerPos = trickAnimation?.winnerPos;

            let flyX = trick.offsetX;
            let flyY = trick.offsetY;
            let flyRotate = trick.rotation;
            let flyScale = 1;
            let flyOpacity = 1;

            if (isStageCollecting && winnerPos) {
              if (winnerPos === 'left') {
                flyX = -480;
                flyY = -280;
                flyRotate = -35;
                flyScale = 0.22;
                flyOpacity = 0;
              } else if (winnerPos === 'right') {
                flyX = 480;
                flyY = -280;
                flyRotate = 35;
                flyScale = 0.22;
                flyOpacity = 0;
              } else {
                flyX = 0;
                flyY = 400;
                flyRotate = 0;
                flyScale = 0.25;
                flyOpacity = 0;
              }
            } else if (isStageWinnerRevealed && isWinnerCard) {
              flyScale = 1.15;
              flyY = trick.offsetY - 14;
            }

            return (
              <div
                key={`${trick.card.id}_${idx}`}
                className="absolute transition-all ease-out"
                style={{
                  transitionDuration: isStageCollecting ? '550ms' : '350ms',
                  transform: `translate(${flyX}px, ${flyY}px) rotate(${flyRotate}deg) scale(${flyScale})`,
                  opacity: flyOpacity,
                  zIndex: isWinnerCard ? 45 : 30 + idx,
                  filter:
                    isStageWinnerRevealed && isWinnerCard
                      ? 'drop-shadow(0 0 25px rgba(251,191,36,0.95)) drop-shadow(0 15px 30px rgba(0,0,0,0.9))'
                      : 'drop-shadow(6px 16px 26px rgba(0,0,0,0.85)) drop-shadow(0 2px 4px rgba(0,0,0,0.6))',
                }}
              >
                {isStageWinnerRevealed && isWinnerCard && (
                  <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 text-amber-950 font-serif font-bold text-xs uppercase tracking-wider shadow-2xl flex items-center gap-1.5 whitespace-nowrap animate-bounce border border-amber-200">
                    <span>👑</span>
                    <span>+{trickAnimation.points} очков</span>
                  </div>
                )}
                <img
                  src={trick.card.image}
                  alt={trick.card.rankName}
                  className={`w-28 h-[168px] sm:w-36 sm:h-[216px] md:w-40 md:h-60 rounded-[7.4%] object-cover shadow-2xl ${
                    isStageWinnerRevealed && isWinnerCard
                      ? 'ring-4 ring-amber-400/90'
                      : ''
                  }`}
                />
              </div>
            );
          })}
        </div>
      ) : gamePhase === 'bidding' || gamePhase === 'talon_reveal' ? (
        <div className="flex flex-col items-center gap-2.5 pointer-events-auto">
          {talonRevealed && (
            <div className="px-3.5 py-1 rounded-full bg-[#18110b]/90 border border-amber-400/70 text-amber-200 font-serif text-xs font-bold shadow-xl flex items-center gap-2 backdrop-blur-md animate-fade-in">
              <span className="text-amber-400 font-sans">🃏</span>
              <span>
                {opponentTalonState
                  ? `Прикуп соперника (${opponentWinnerName || opponentTalonState.winnerName}):`
                  : 'В прикупе:'}
              </span>
              <span className="font-mono text-amber-300 text-sm font-black">
                {talon.reduce((sum, c) => sum + c.points, 0)} очков
              </span>
            </div>
          )}

          <div
            onClick={() => {
              if (opponentTalonState && onConfirmOpponentTalon) {
                onConfirmOpponentTalon();
              }
            }}
            className={`flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 rounded-3xl bg-black/25 border border-white/5 transition-all ${
              gamePhase === 'talon_reveal'
                ? 'scale-105 sm:scale-110 shadow-2xl ring-2 ring-amber-400/60'
                : ''
            } ${opponentTalonState ? 'cursor-pointer hover:bg-black/40' : 'cursor-default'}`}
            title={
              opponentTalonState
                ? 'Нажмите на карты прикупа для продолжения'
                : 'Прикуп (3 карты, откроется после торгов)'
            }
          >
            {talon.map((card, i) => (
              <div
                key={card.id}
                className="relative transition-all duration-500"
                style={{
                  filter: 'drop-shadow(5px 14px 22px rgba(0,0,0,0.85))',
                  transform: `rotate(${(i - 1) * 3}deg)`,
                }}
              >
                <img
                  src={talonRevealed ? card.image : '/cards/card_back.webp'}
                  alt={talonRevealed ? card.rankName : 'Рубашка прикупа'}
                  className="w-24 h-36 sm:w-32 sm:h-48 rounded-[7.4%] object-cover"
                />
                {talonRevealed && (
                  <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-black/90 border border-amber-500/50 text-[11px] font-mono font-bold text-amber-300 shadow-md whitespace-nowrap">
                    +{card.points}
                  </div>
                )}
              </div>
            ))}
          </div>

          {opponentTalonState && (
            <div className="flex flex-col items-center gap-2 mt-2 animate-slide-up z-50">
              <button
                onClick={onConfirmOpponentTalon}
                className="px-8 py-3 rounded-2xl bg-gradient-to-b from-[#fcd34d] via-[#f59e0b] to-[#d97706] hover:brightness-110 active:scale-95 text-white font-sans font-black text-sm md:text-base uppercase tracking-wider shadow-[0_4px_16px_rgba(245,158,11,0.5)] border border-amber-200/70 transition-all cursor-pointer flex items-center gap-2"
              >
                <span>
                  {opponentTalonState.isWeakTalon && !opponentTalonState.botHasMarriage
                    ? 'ПЕРЕСДАТЬ КАРТЫ'
                    : 'OK'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-[11px] text-amber-200/90 font-sans text-center drop-shadow bg-black/60 px-3 py-1 rounded-full border border-white/10">
                {opponentTalonState.isWeakTalon && !opponentTalonState.botHasMarriage
                  ? `У соперника нет марьяжа при ${opponentTalonState.points} очках — нажмите для пересдачи`
                  : 'Нажмите OK, когда закончите ознакомление с прикупом'}
              </span>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
