import React, { useState } from 'react';
import { Card, GamePhase, PlayerPosition } from '../../types/game';
import { MARRIAGE_POINTS } from '../../utils/deck';
import { playCardHoverSound } from '../../utils/audio';

interface PlayerHandProps {
  cards: Card[];
  gamePhase: GamePhase;
  currentTurnPlayer?: PlayerPosition;
  highestBidder: PlayerPosition;
  selectedDiscardIds: string[];
  legalCardIds?: string[];
  trickCardsLength: number;
  playerTricksTaken: number;
  onPlayCard: (card: Card) => void;
  onToggleDiscard: (cardId: string) => void;
  leftPlayerName: string;
  rightPlayerName: string;
}

export const PlayerHand: React.FC<PlayerHandProps> = ({
  cards,
  gamePhase,
  currentTurnPlayer,
  highestBidder,
  selectedDiscardIds,
  legalCardIds,
  trickCardsLength,
  playerTricksTaken,
  onPlayCard,
  onToggleDiscard,
  leftPlayerName,
  rightPlayerName,
}) => {
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  const count = cards.length;
  const isDenseHand = count >= 9;
  const overlapClass = isDenseHand
    ? '-ml-12 sm:-ml-14 md:-ml-14 lg:-ml-12 first:ml-0'
    : '-ml-8 sm:-ml-10 md:-ml-11 first:ml-0';

  const hasAcesMarriage = cards.filter((c) => c.rank === 'A').length === 4;

  return (
    <div className="absolute -bottom-4 sm:-bottom-5 left-0 right-0 z-30 flex justify-center pb-1 pointer-events-none">
      <div className="flex items-end justify-center pointer-events-auto px-20 sm:px-36 md:px-48 max-w-full">
        {cards.map((card, idx) => {
          const isHovered = hoveredCardId === card.id;
          const discardOrderIdx = selectedDiscardIds.indexOf(card.id);
          const isSelectedForDiscard = discardOrderIdx !== -1;
          const isLegal = gamePhase !== 'playing' || !legalCardIds || legalCardIds.includes(card.id);
          const isPlayerTurnToPlay = gamePhase === 'playing' && currentTurnPlayer === 'bottom';
          const hasSuitRestriction =
            isPlayerTurnToPlay && legalCardIds && legalCardIds.length < count;

          const rot = (idx - (count - 1) / 2) * (isDenseHand ? 1.4 : 1.8);
          const lift = isSelectedForDiscard
            ? -48
            : isHovered && (!isPlayerTurnToPlay || isLegal)
            ? -34
            : hasSuitRestriction && isLegal
            ? -16
            : 0;

          const isAcesMarriageCard = card.rank === 'A' && hasAcesMarriage;
          const isMarriageCard =
            (card.rank === 'K' || card.rank === 'Q') &&
            cards.some(
              (c) => c.suit === card.suit && c.rank === (card.rank === 'K' ? 'Q' : 'K')
            );
          const isFirstLead = isPlayerTurnToPlay && trickCardsLength === 0;

          return (
            <div
              key={card.id}
              onMouseEnter={() => {
                if (isLegal || !isPlayerTurnToPlay) {
                  setHoveredCardId(card.id);
                  playCardHoverSound();
                }
              }}
              onMouseLeave={() => setHoveredCardId(null)}
              onClick={() => {
                if (gamePhase === 'discarding' && highestBidder === 'bottom') {
                  onToggleDiscard(card.id);
                } else if (isPlayerTurnToPlay && isLegal) {
                  onPlayCard(card);
                }
              }}
              className={`relative ${overlapClass} transition-all duration-200 ease-out shrink-0 ${
                isPlayerTurnToPlay && !isLegal
                  ? 'opacity-35 brightness-50 cursor-not-allowed scale-95'
                  : 'cursor-pointer'
              }`}
              style={{
                transform: `translateY(${lift}px) rotate(${rot}deg) scale(${
                  isSelectedForDiscard
                    ? 1.1
                    : isHovered && isLegal
                    ? 1.07
                    : hasSuitRestriction && isLegal
                    ? 1.04
                    : 1
                })`,
                zIndex: isSelectedForDiscard
                  ? 60
                  : isHovered
                  ? 50
                  : hasSuitRestriction && isLegal
                  ? 35
                  : idx,
                filter: isSelectedForDiscard
                  ? 'drop-shadow(0 25px 35px rgba(245,158,11,0.85)) drop-shadow(0 0 16px rgba(251,191,36,0.9))'
                  : isHovered && isLegal
                  ? 'drop-shadow(0 22px 35px rgba(0,0,0,0.95)) drop-shadow(0 0 10px rgba(245,158,11,0.5))'
                  : hasSuitRestriction && isLegal
                  ? 'drop-shadow(0 16px 26px rgba(245,158,11,0.7)) drop-shadow(0 0 14px rgba(251,191,36,0.75))'
                  : 'drop-shadow(-5px 10px 18px rgba(0,0,0,0.75))',
              }}
            >
              {/* Пометка адресата сноса */}
              {isSelectedForDiscard && (
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber-500 text-amber-950 font-sans font-black text-[10px] whitespace-nowrap max-w-[120px] truncate shadow-lg border border-amber-200 z-50 pointer-events-none">
                  → {discardOrderIdx === 0 ? leftPlayerName : rightPlayerName}
                </div>
              )}

              {/* Подсказка о Тузном марьяже */}
              {isHovered && isFirstLead && isAcesMarriageCard && (
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl text-[11px] font-serif font-bold whitespace-nowrap shadow-2xl z-50 pointer-events-none animate-zoom-in flex items-center gap-1.5 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 text-amber-950 border border-amber-200 ring-2 ring-amber-400/80">
                  <span>👑</span>
                  <span>Тузный марьяж (+200 очков) — козырь {card.suit}</span>
                </div>
              )}

              {/* Подсказка о марьяже K+Q */}
              {isHovered && isFirstLead && isMarriageCard && !isAcesMarriageCard && (
                <div
                  className={`absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl text-[11px] font-serif font-bold whitespace-nowrap shadow-2xl z-50 pointer-events-none animate-zoom-in flex items-center gap-1.5 ${
                    playerTricksTaken > 0
                      ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-amber-950 border border-amber-200'
                      : 'bg-black/95 text-rose-300 border border-rose-500/70'
                  }`}
                >
                  {playerTricksTaken > 0 ? (
                    <>
                      <span>👑</span>
                      <span>Объявить марьяж (+{MARRIAGE_POINTS[card.suit]})</span>
                    </>
                  ) : (
                    <>
                      <span>🔒</span>
                      <span>Марьяж доступен после первой взятой взятки</span>
                    </>
                  )}
                </div>
              )}

              <img
                src={card.image}
                alt={`${card.rankName} ${card.suitName}`}
                className={`w-24 h-36 sm:w-28 sm:h-[168px] md:w-36 md:h-[216px] lg:w-40 lg:h-60 rounded-[7.4%] object-cover shadow-2xl ${
                  isSelectedForDiscard
                    ? 'ring-4 ring-amber-400'
                    : hasSuitRestriction && isLegal
                    ? 'ring-2 ring-amber-400/70'
                    : ''
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
