import React, { useState } from 'react';
import { Menu, Volume2, VolumeX, Layers } from 'lucide-react';
import {
  Card,
  Player,
  TrickCard,
  Suit,
  MarriageEvent,
  ScoreRound,
  GamePhase,
  BiddingState,
  DiscardState,
  PlayerPosition,
  RoundEndResult,
  TrickAnimationState,
  DiscardFlyState,
  CompletedTrick,
  RedealPromptState,
  GameOverResult,
  WeakTalonChoice,
  OpponentTalonState,
  SpeechEntry,
} from '../types/game';
import { SUIT_NAMES_RU } from '../utils/deck';
import { isSoundEnabled, setSoundEnabled, playCardSlideSound } from '../utils/audio';
import { PlayerSeat } from './board/PlayerSeat';
import { PlayerHand } from './board/PlayerHand';
import { CenterTableArea } from './board/CenterTableArea';
import { ScoreSheetModal } from './ui/ScoreSheetModal';
import { BiddingControls } from './ui/BiddingControls';
import { DiscardControls } from './ui/DiscardControls';
import { WeakTalonControls } from './ui/WeakTalonControls';
import { SpeechBubble } from './ui/SpeechBubble';
import { RoundEndModal } from './ui/RoundEndModal';
import { RedealModal } from './ui/RedealModal';
import { GameOverModal } from './ui/GameOverModal';
import { TrickHistoryModal } from './ui/TrickHistoryModal';
import { ConcedeModal } from './ui/ConcedeModal';
import { MarriageBanner } from './ui/MarriageBanner';

interface TableBoardProps {
  gamePhase: GamePhase;
  playerHand: Card[];
  leftHandCount: number;
  rightHandCount: number;
  talon: Card[];
  talonRevealed: boolean;
  trickCards: TrickCard[];
  onPlayCard: (card: Card) => void;
  players: Record<PlayerPosition, Player>;
  activeTrump: Suit | null;
  marriageEvent?: MarriageEvent | null;
  onDismissMarriage?: () => void;
  onDeal: () => void;
  rounds: ScoreRound[];
  bidding: BiddingState;
  discardState: DiscardState;
  onPlaceBid: (bid: number) => void;
  onPass: () => void;
  onToggleSelectCardToDiscard: (cardId: string) => void;
  onSwapDiscardTargets?: () => void;
  onAdjustFinalBid: (newBid: number) => void;
  onConfirmDiscard: () => void;
  currentTurnPlayer?: PlayerPosition;
  legalCardIds?: string[];
  roundEndResult?: RoundEndResult | null;
  onNextRound?: () => void;
  trickAnimation?: TrickAnimationState | null;
  discardFly?: DiscardFlyState;
  botReactions?: Partial<Record<'left' | 'right', SpeechEntry>>;
  redealPrompt?: RedealPromptState | null;
  onConfirmRedeal?: () => void;
  onContinueRedeal?: () => void;
  gameOverResult?: GameOverResult | null;
  onRestartGame?: () => void;
  completedTricks?: CompletedTrick[];
  onConcedeGame?: () => void;
  weakTalonChoice?: WeakTalonChoice | null;
  onPlayWithWeakTalon?: () => void;
  onRedealWeakTalon?: () => void;
  tricksTaken?: Record<PlayerPosition, number>;
  opponentTalonState?: OpponentTalonState | null;
  onConfirmOpponentTalon?: () => void;
  allTricksByRound?: Record<number, CompletedTrick[]>;
  currentRound?: number;
  roundPoints?: Record<PlayerPosition, number>;
  trumpAnnouncer?: PlayerPosition | null;
  isBiddingBlocked?: boolean;
  onRenamePlayer?: (pos: PlayerPosition, name: string) => void;
}

export const TableBoard: React.FC<TableBoardProps> = ({
  gamePhase,
  playerHand,
  leftHandCount,
  rightHandCount,
  talon,
  talonRevealed,
  trickCards,
  onPlayCard,
  players,
  activeTrump,
  marriageEvent = null,
  onDismissMarriage,
  onDeal,
  rounds,
  bidding,
  discardState,
  onPlaceBid,
  onPass,
  onToggleSelectCardToDiscard,
  onSwapDiscardTargets,
  onAdjustFinalBid,
  onConfirmDiscard,
  currentTurnPlayer,
  legalCardIds,
  roundEndResult,
  onNextRound,
  trickAnimation,
  discardFly,
  botReactions,
  redealPrompt,
  onConfirmRedeal,
  onContinueRedeal,
  gameOverResult,
  onRestartGame,
  completedTricks,
  onConcedeGame,
  weakTalonChoice,
  onPlayWithWeakTalon,
  onRedealWeakTalon,
  tricksTaken,
  opponentTalonState,
  onConfirmOpponentTalon,
  allTricksByRound,
  currentRound,
  roundPoints = { bottom: 0, left: 0, right: 0 },
  trumpAnnouncer = null,
  isBiddingBlocked = false,
  onRenamePlayer,
}) => {
  const [isScoreSheetOpen, setIsScoreSheetOpen] = useState(false);
  const [isTrickHistoryOpen, setIsTrickHistoryOpen] = useState(false);
  const [isConcedeModalOpen, setIsConcedeModalOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playCardSlideSound();
  };

  const trumpGlowClass = {
    '♠': 'from-blue-600/40 via-blue-500/10',
    '♣': 'from-[#4ade80]/45 via-[#22c55e]/15',
    '♦': 'from-amber-500/40 via-amber-600/10',
    '♥': 'from-rose-600/45 via-rose-500/15',
  }[activeTrump || '♣'];

  const winnerName = players[bidding.highestBidder].name;
  const currentContract =
    gamePhase === 'bidding'
      ? bidding.currentBid
      : discardState.finalBid || bidding.currentBid || 100;

  const leadTrickCard = trickCards[0]?.card || null;
  let turnPrompt = '';
  if (currentTurnPlayer === 'bottom') {
    if (leadTrickCard) {
      const hasLeadSuit = playerHand.some((c) => c.suit === leadTrickCard.suit);
      if (hasLeadSuit) {
        turnPrompt = `Ваш ход — ходите в масть ${leadTrickCard.suit} (${SUIT_NAMES_RU[leadTrickCard.suit]})`;
      } else if (activeTrump && playerHand.some((c) => c.suit === activeTrump)) {
        turnPrompt = `Масти нет — бейте козырем ${activeTrump} (${SUIT_NAMES_RU[activeTrump]})`;
      } else {
        turnPrompt = 'Масти и козыря нет — сброс любой карты';
      }
    } else {
      const hasMarriageInHand = (['♠', '♣', '♦', '♥'] as const).some(
        (s) =>
          playerHand.some((c) => c.suit === s && c.rank === 'K') &&
          playerHand.some((c) => c.suit === s && c.rank === 'Q')
      );
      const playerTaken = tricksTaken?.bottom || 0;
      if (hasMarriageInHand && playerTaken === 0) {
        turnPrompt = 'Ваш ход — марьяж можно объявить только после первой взятой взятки';
      } else if (hasMarriageInHand && playerTaken > 0) {
        turnPrompt = 'Ваш ход — можно объявить марьяж (ход с Дамы или Короля) или пойти любой картой';
      } else {
        turnPrompt = 'Ваш ход — начните взятку любой картой';
      }
    }
  } else if (currentTurnPlayer === 'left') {
    turnPrompt = `Ход: ${players.left.name}...`;
  } else {
    turnPrompt = `Ход: ${players.right.name}...`;
  }

  const isWinningTrick = (pos: PlayerPosition) =>
    trickAnimation?.stage === 'winner_revealed' && trickAnimation.winnerPos === pos;

  const isPlayerTurn = (pos: PlayerPosition) =>
    (bidding.activeBidder === pos && gamePhase === 'bidding') ||
    (currentTurnPlayer === pos && gamePhase === 'playing');

  return (
    <div
      className="relative w-screen h-screen overflow-hidden select-none bg-black bg-cover bg-center font-sans"
      style={{ backgroundImage: `url('/table_wood.webp')` }}
    >
      {/* Свечение козыря сверху */}
      <div
        className={`absolute top-0 left-1/4 right-1/4 h-28 bg-gradient-to-b ${trumpGlowClass} to-transparent blur-xl pointer-events-none transition-all duration-700`}
      />

      {/* Баннер объявленного марьяжа */}
      <MarriageBanner marriage={marriageEvent} onDismiss={onDismissMarriage} />

      {/* Игроки за столом */}
      <PlayerSeat
        pos="left"
        player={players.left}
        roundPts={roundPoints.left || 0}
        isWinningTrick={isWinningTrick('left')}
        isTurn={isPlayerTurn('left')}
        activeTrump={activeTrump}
        trumpAnnouncer={trumpAnnouncer}
        isContractor={bidding.highestBidder === 'left'}
        currentContract={currentContract}
        handCount={leftHandCount}
        onRenamePlayer={onRenamePlayer}
      />

      <PlayerSeat
        pos="right"
        player={players.right}
        roundPts={roundPoints.right || 0}
        isWinningTrick={isWinningTrick('right')}
        isTurn={isPlayerTurn('right')}
        activeTrump={activeTrump}
        trumpAnnouncer={trumpAnnouncer}
        isContractor={bidding.highestBidder === 'right'}
        currentContract={currentContract}
        handCount={rightHandCount}
        onRenamePlayer={onRenamePlayer}
      />

      <PlayerSeat
        pos="bottom"
        player={players.bottom}
        roundPts={roundPoints.bottom || 0}
        isWinningTrick={isWinningTrick('bottom')}
        isTurn={isPlayerTurn('bottom')}
        activeTrump={activeTrump}
        trumpAnnouncer={trumpAnnouncer}
        isContractor={bidding.highestBidder === 'bottom'}
        currentContract={currentContract}
        onRenamePlayer={onRenamePlayer}
      />

      {/* Реплики игроков */}
      {(gamePhase === 'bidding' || gamePhase === 'talon_reveal') && (
        <>
          <SpeechBubble entry={bidding.speeches.left} position="left" />
          <SpeechBubble entry={bidding.speeches.right} position="right" />
          <SpeechBubble entry={bidding.speeches.bottom} position="bottom" />
        </>
      )}
      {gamePhase === 'playing' && (
        <>
          <SpeechBubble entry={botReactions?.left} position="left" isReaction />
          <SpeechBubble entry={botReactions?.right} position="right" isReaction />
        </>
      )}

      {/* Центр стола: прикуп или взятка */}
      <CenterTableArea
        gamePhase={gamePhase}
        trickCards={trickCards}
        trickAnimation={trickAnimation}
        talon={talon}
        talonRevealed={talonRevealed}
        opponentTalonState={opponentTalonState}
        opponentWinnerName={
          opponentTalonState ? players[opponentTalonState.winner].name : undefined
        }
        onConfirmOpponentTalon={onConfirmOpponentTalon}
      />

      {/* Подсказка хода */}
      {gamePhase === 'playing' && (
        <div className="hidden sm:flex absolute bottom-56 md:bottom-[268px] lg:bottom-[280px] inset-x-0 z-40 justify-center pointer-events-none animate-fade-in px-3">
          <div className="px-5 py-1.5 rounded-full bg-black/85 backdrop-blur-md border border-amber-500/60 shadow-2xl flex items-center gap-2.5 text-xs md:text-sm font-serif font-bold text-amber-100 whitespace-nowrap">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                currentTurnPlayer === 'bottom' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-ping'
              }`}
            />
            <span>{turnPrompt}</span>
          </div>
        </div>
      )}

      {/* Рука игрока */}
      <PlayerHand
        cards={playerHand}
        gamePhase={gamePhase}
        currentTurnPlayer={currentTurnPlayer}
        highestBidder={bidding.highestBidder}
        selectedDiscardIds={discardState.selectedCardIds}
        legalCardIds={legalCardIds}
        trickCardsLength={trickCards.length}
        playerTricksTaken={tricksTaken?.bottom || 0}
        onPlayCard={onPlayCard}
        onToggleDiscard={onToggleSelectCardToDiscard}
        leftPlayerName={players.left.name}
        rightPlayerName={players.right.name}
      />

      {/* Панель торгов */}
      {gamePhase === 'bidding' && (
        <BiddingControls
          bidding={bidding}
          onPlaceBid={onPlaceBid}
          onPass={onPass}
          isPlayerTurn={bidding.activeBidder === 'bottom'}
          activeBidderName={players[bidding.activeBidder].name}
          isPlayerOnBarrel={players.bottom.barrelCount > 0}
          isBlocked={isBiddingBlocked}
        />
      )}

      {/* Выбор при слабом прикупе */}
      {weakTalonChoice && onPlayWithWeakTalon && onRedealWeakTalon && (
        <WeakTalonControls
          choice={weakTalonChoice}
          onPlay={onPlayWithWeakTalon}
          onRedeal={onRedealWeakTalon}
        />
      )}

      {/* Панель сноса и повышения заказа */}
      {gamePhase === 'discarding' && (
        <DiscardControls
          selectedCount={discardState.selectedCardIds.length}
          selectedCards={discardState.selectedCardIds
            .map((id) => playerHand.find((c) => c.id === id))
            .filter((c): c is Card => Boolean(c))}
          minBid={bidding.currentBid}
          finalBid={discardState.finalBid}
          onAdjustBid={onAdjustFinalBid}
          onSwapTargets={onSwapDiscardTargets}
          onConfirmDiscard={onConfirmDiscard}
          onConcede={onConcedeGame ? () => setIsConcedeModalOpen(true) : undefined}
          isPlayerWinner={bidding.highestBidder === 'bottom'}
          winnerName={winnerName}
          leftPlayerName={players.left.name}
          rightPlayerName={players.right.name}
          isPlayerOnBarrel={players.bottom.barrelCount > 0}
        />
      )}

      {/* Кнопки управления в правом нижнем углу */}
      <div className="absolute bottom-4 sm:bottom-5 right-4 sm:right-5 md:right-8 z-40 flex items-center gap-2 sm:gap-2.5">
        <button
          onClick={toggleSound}
          className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-300/80 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
          title={soundOn ? 'Выключить звук' : 'Включить звук'}
        >
          {soundOn ? <Volume2 className="w-5 h-5 text-slate-700" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
        </button>

        <button
          onClick={() => setIsScoreSheetOpen(true)}
          className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-300/80 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
          title="Таблица счёта (Пуля) и правила"
        >
          <Menu className="w-5 h-5 text-slate-700" />
        </button>

        <button
          onClick={() => setIsTrickHistoryOpen(true)}
          className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-300/80 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer relative"
          title={`История сыгранных взяток (${completedTricks?.length || 0}/8)`}
        >
          <Layers className="w-5 h-5 text-slate-700" />
          {completedTricks && completedTricks.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-slate-950 font-mono text-[10px] font-bold rounded-full flex items-center justify-center">
              {completedTricks.length}
            </span>
          )}
        </button>
      </div>

      {/* Анимация полета сносимых карт */}
      {discardFly?.active && (
        <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center">
          {discardFly.playerDiscardLeft && (
            <div
              className="absolute"
              style={{ animation: 'flyToLeftBot 700ms forwards cubic-bezier(0.2, 0.8, 0.2, 1)' }}
            >
              <img
                src={discardFly.playerDiscardLeft.image}
                alt={`Снос: ${players.left.name}`}
                className="w-28 h-[168px] sm:w-32 sm:h-48 rounded-xl border border-amber-300 ring-2 ring-amber-400 shadow-2xl"
              />
            </div>
          )}
          {discardFly.playerDiscardRight && (
            <div
              className="absolute"
              style={{ animation: 'flyToRightBot 700ms forwards cubic-bezier(0.2, 0.8, 0.2, 1)' }}
            >
              <img
                src={discardFly.playerDiscardRight.image}
                alt={`Снос: ${players.right.name}`}
                className="w-28 h-[168px] sm:w-32 sm:h-48 rounded-xl border border-amber-300 ring-2 ring-amber-400 shadow-2xl"
              />
            </div>
          )}
          {discardFly.botSource && (
            <>
              <div
                className="absolute"
                style={{
                  animation:
                    discardFly.botSource === 'left'
                      ? 'flyFromLeftToPlayer 750ms forwards cubic-bezier(0.2, 0.8, 0.2, 1)'
                      : 'flyFromRightToPlayer 750ms forwards cubic-bezier(0.2, 0.8, 0.2, 1)',
                }}
              >
                <img
                  src={discardFly.receivedCard?.image || '/cards/card_back.webp'}
                  alt="Карта от бота"
                  className="w-28 h-[168px] sm:w-32 sm:h-48 rounded-xl border border-amber-300 ring-2 ring-amber-400 shadow-2xl"
                />
              </div>
              <div
                className="absolute"
                style={{
                  animation:
                    discardFly.botSource === 'left'
                      ? 'flyFromLeftToRight 750ms forwards cubic-bezier(0.2, 0.8, 0.2, 1)'
                      : 'flyFromRightToLeft 750ms forwards cubic-bezier(0.2, 0.8, 0.2, 1)',
                }}
              >
                <img
                  src="/cards/card_back.webp"
                  alt="Карта сопернику"
                  className="w-24 h-36 rounded-lg border border-black/50 shadow-xl"
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* Модальные окна */}
      <ScoreSheetModal
        isOpen={isScoreSheetOpen}
        onClose={() => setIsScoreSheetOpen(false)}
        rounds={rounds}
        players={players}
      />

      <RoundEndModal
        isOpen={gamePhase === 'round_end'}
        result={roundEndResult || null}
        players={players}
        onNextRound={onNextRound || onDeal}
        onOpenTrickHistory={() => setIsTrickHistoryOpen(true)}
        trickCount={completedTricks?.length || 8}
      />

      <RedealModal
        prompt={redealPrompt || null}
        players={players}
        onRedeal={onConfirmRedeal || onDeal}
        onContinue={onContinueRedeal || (() => {})}
      />

      <ConcedeModal
        isOpen={isConcedeModalOpen}
        contractValue={discardState.finalBid || bidding.currentBid}
        opponentNames={[players.left.name, players.right.name]}
        onConfirm={() => {
          setIsConcedeModalOpen(false);
          onConcedeGame?.();
        }}
        onCancel={() => setIsConcedeModalOpen(false)}
      />

      <GameOverModal
        result={gameOverResult || null}
        players={players}
        onRestartGame={onRestartGame || onDeal}
      />

      <TrickHistoryModal
        isOpen={isTrickHistoryOpen}
        onClose={() => setIsTrickHistoryOpen(false)}
        tricks={completedTricks || []}
        players={players}
        allTricksByRound={allTricksByRound}
        currentRound={currentRound || rounds.length + 1}
      />
    </div>
  );
};
