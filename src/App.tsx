import React, { useEffect, useReducer, useRef } from 'react';
import { TableBoard } from './components/TableBoard';
import { Card } from './types/game';
import {
  gameReducer,
  loadSavedGameState,
  MAX_BID,
  saveGameState,
} from './state/gameReducer';
import { useGameTimers } from './hooks/useGameTimers';
import { registerDevHooks } from './dev/debugHooks';
import { calculateMaxBotBid, chooseBotCardToPlay } from './utils/ai';
import { getLegalCardsToPlay, checkMarriageOnPlay } from './utils/rules';
import {
  playCardFlipSound,
  playCardSlideSound,
  playCardSnapSound,
  playMarriageFanfareSound,
  playTrickWinChime,
  playWhooshSweepSound,
} from './utils/audio';

export const App: React.FC = () => {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadSavedGameState);
  const { scheduleTimer, clearAllTimers } = useGameTimers();

  const stateRef = useRef(state);
  stateRef.current = state;

  // Сохранение прогресса партии в localStorage
  useEffect(() => {
    saveGameState(state);
  }, [state]);

  // Dev-хуки только в режиме разработки
  useEffect(() => {
    return registerDevHooks(dispatch, () => stateRef.current);
  }, []);

  // Автоматическая пересдача при слабой руке бота или выборе пересдачи слабого прикупа
  useEffect(() => {
    if (!state.isAutoRedealing) return;
    scheduleTimer(
      'auto_redeal',
      () => {
        playCardSlideSound();
        dispatch({ type: 'DEAL_ROUND', isRedeal: true });
      },
      1800
    );
  }, [state.isAutoRedealing, scheduleTimer]);

  // Авто-скрытие реплик ботов (каждый бот сбрасывает свой таймер)
  useEffect(() => {
    if (state.botReactions.left) {
      scheduleTimer('reaction_left', () => dispatch({ type: 'CLEAR_BOT_REACTION', botPos: 'left' }), 2800);
    }
  }, [state.botReactions.left, scheduleTimer]);

  useEffect(() => {
    if (state.botReactions.right) {
      scheduleTimer('reaction_right', () => dispatch({ type: 'CLEAR_BOT_REACTION', botPos: 'right' }), 2800);
    }
  }, [state.botReactions.right, scheduleTimer]);

  // Авто-скрытие баннера марьяжа
  useEffect(() => {
    if (!state.marriageEvent) return;
    scheduleTimer('marriage_banner', () => dispatch({ type: 'DISMISS_MARRIAGE' }), 3000);
  }, [state.marriageEvent, scheduleTimer]);

  // Ход бота в торгах (блокируется при открытом RedealModal или авто-пересдаче)
  useEffect(() => {
    if (state.gamePhase !== 'bidding') return;
    if (state.redealPrompt?.active || state.isAutoRedealing) return;
    if (state.bidding.activeBidder === 'bottom') return;

    const botPos = state.bidding.activeBidder;
    const botHand = state.hands[botPos];
    const isBotOnBarrel = state.players[botPos].barrelCount > 0;
    const currentBid = state.bidding.currentBid;

    scheduleTimer(
      'bot_bid',
      () => {
        const maxBid = calculateMaxBotBid(botHand, botPos, isBotOnBarrel);
        const minRequired = Math.max(currentBid + 5, isBotOnBarrel ? 120 : 100);
        playCardSlideSound();

        if (maxBid >= minRequired && minRequired <= MAX_BID) {
          dispatch({ type: 'PLACE_BID', bidder: botPos, amount: minRequired });
        } else {
          dispatch({ type: 'PASS_BID', bidder: botPos });
        }
      },
      1000
    );
  }, [
    state.gamePhase,
    state.redealPrompt?.active,
    state.isAutoRedealing,
    state.bidding.activeBidder,
    state.bidding.currentBid,
    state.hands,
    state.players,
    scheduleTimer,
  ]);

  // Вскрытие прикупа для игрока (1.2 сек на просмотр открытого прикупа)
  useEffect(() => {
    if (state.gamePhase === 'talon_reveal') {
      playCardFlipSound();
    }
  }, [state.gamePhase]);

  useEffect(() => {
    if (state.gamePhase !== 'talon_reveal') return;
    if (state.bidding.highestBidder !== 'bottom') return;
    if (state.weakTalonChoice) return;

    scheduleTimer(
      'resolve_player_talon',
      () => dispatch({ type: 'RESOLVE_PLAYER_TALON' }),
      1200
    );
  }, [state.gamePhase, state.bidding.highestBidder, state.weakTalonChoice, scheduleTimer]);

  // Завершение полета карт после сноса бота
  useEffect(() => {
    if (!state.pendingOpponentDiscard || !state.discardFly.active) return;
    scheduleTimer(
      'complete_opponent_discard',
      () => dispatch({ type: 'COMPLETE_OPPONENT_DISCARD' }),
      900
    );
  }, [state.pendingOpponentDiscard, state.discardFly.active, scheduleTimer]);

  // Завершение полета карт после сноса игрока
  useEffect(() => {
    if (!state.discardFly.active || !state.discardFly.playerDiscardLeft) return;
    scheduleTimer(
      'finish_player_discard',
      () => dispatch({ type: 'FINISH_PLAYER_DISCARD' }),
      700
    );
  }, [state.discardFly.active, state.discardFly.playerDiscardLeft, scheduleTimer]);

  // Ход ботов в фазе розыгрыша
  useEffect(() => {
    if (state.gamePhase !== 'playing') return;
    if (state.currentTurnPlayer === 'bottom') return;
    if (state.trickCards.length >= 3) return;
    if (state.trickCards.some((t) => t.playerId === state.currentTurnPlayer)) return;

    const botPos = state.currentTurnPlayer;
    const botHand = state.hands[botPos];
    if (botHand.length === 0) return;

    const botHasTakenTricks = (state.tricksTaken[botPos] || 0) > 0;
    const isContractor = state.bidding.highestBidder === botPos;

    scheduleTimer(
      'bot_play',
      () => {
        const decision = chooseBotCardToPlay(
          botPos,
          botHand,
          state.trickCards,
          state.activeTrump,
          botHasTakenTricks,
          isContractor
        );
        if (decision.isMarriageAnnouncement) {
          playMarriageFanfareSound();
        }
        playCardSnapSound();
        dispatch({ type: 'PLAY_CARD', player: botPos, card: decision.card });
      },
      850
    );
  }, [
    state.gamePhase,
    state.currentTurnPlayer,
    state.trickCards,
    state.hands,
    state.activeTrump,
    state.tricksTaken,
    state.bidding.highestBidder,
    scheduleTimer,
  ]);

  // 3-фазная анимация сбора взятки (3 карты на столе)
  useEffect(() => {
    if (state.gamePhase !== 'playing' || state.trickCards.length < 3) return;

    scheduleTimer(
      'trick_stage_winner',
      () => {
        playTrickWinChime();
        dispatch({ type: 'START_TRICK_WINNER_STAGE' });
      },
      450
    );

    scheduleTimer(
      'trick_stage_collect',
      () => {
        playWhooshSweepSound();
        dispatch({ type: 'START_TRICK_COLLECT_STAGE' });
      },
      1100
    );

    scheduleTimer(
      'trick_stage_complete',
      () => {
        dispatch({ type: 'COMPLETE_TRICK' });
      },
      1650
    );
  }, [state.gamePhase, state.trickCards.length, scheduleTimer]);

  const handleDeal = () => {
    clearAllTimers();
    playCardSlideSound();
    dispatch({ type: 'DEAL_ROUND', isRedeal: false });
  };

  const handleRestartGame = () => {
    clearAllTimers();
    playCardSlideSound();
    dispatch({ type: 'RESTART_GAME' });
  };

  const handlePlaceBid = (amount: number) => {
    if (state.redealPrompt?.active || state.isAutoRedealing) return;
    playCardSlideSound();
    dispatch({ type: 'PLACE_BID', bidder: 'bottom', amount });
  };

  const handlePass = () => {
    if (state.redealPrompt?.active || state.isAutoRedealing) return;
    playCardSlideSound();
    dispatch({ type: 'PASS_BID', bidder: 'bottom' });
  };

  const handleConfirmOpponentTalon = () => {
    if (!state.opponentTalonState) return;
    if (!(state.opponentTalonState.isWeakTalon && !state.opponentTalonState.botHasMarriage)) {
      playWhooshSweepSound();
    } else {
      playCardFlipSound();
    }
    dispatch({ type: 'CONFIRM_OPPONENT_TALON' });
  };

  const handleConfirmDiscard = () => {
    if (state.discardState.selectedCardIds.length !== 2 || state.discardFly.active) return;
    playWhooshSweepSound();
    dispatch({ type: 'START_PLAYER_DISCARD' });
  };

  const handleConcedeGame = () => {
    clearAllTimers();
    playWhooshSweepSound();
    dispatch({ type: 'CONCEDE_ROUND' });
  };

  const handlePlayCard = (card: Card) => {
    if (state.gamePhase !== 'playing' || state.currentTurnPlayer !== 'bottom') return;
    const hand = state.hands.bottom;
    const leadCard = state.trickCards[0]?.card || null;
    const legal = getLegalCardsToPlay(hand, leadCard, state.activeTrump);
    if (!legal.some((c) => c.id === card.id)) return;

    if (state.trickCards.length === 0) {
      const hasTakenTricks = (state.tricksTaken.bottom || 0) > 0;
      if (checkMarriageOnPlay(hand, card, true, hasTakenTricks)) {
        playMarriageFanfareSound();
      }
    }
    playCardSnapSound();
    dispatch({ type: 'PLAY_CARD', player: 'bottom', card });
  };

  const leadCard = state.trickCards[0]?.card || null;
  const legalCards =
    state.gamePhase === 'playing' && state.currentTurnPlayer === 'bottom'
      ? getLegalCardsToPlay(state.hands.bottom, leadCard, state.activeTrump)
      : state.hands.bottom;
  const legalCardIds = legalCards.map((c) => c.id);

  return (
    <TableBoard
      gamePhase={state.gamePhase}
      playerHand={state.hands.bottom}
      leftHandCount={state.hands.left.length}
      rightHandCount={state.hands.right.length}
      talon={state.talon}
      talonRevealed={state.talonRevealed}
      trickCards={state.trickCards}
      onPlayCard={handlePlayCard}
      players={state.players}
      activeTrump={state.activeTrump}
      marriageEvent={state.marriageEvent}
      onDismissMarriage={() => dispatch({ type: 'DISMISS_MARRIAGE' })}
      onDeal={handleDeal}
      rounds={state.rounds}
      bidding={state.bidding}
      discardState={state.discardState}
      onPlaceBid={handlePlaceBid}
      onPass={handlePass}
      onToggleSelectCardToDiscard={(cardId) => {
        playCardSlideSound();
        dispatch({ type: 'TOGGLE_DISCARD_CARD', cardId });
      }}
      onSwapDiscardTargets={() => {
        playCardSlideSound();
        dispatch({ type: 'SWAP_DISCARD_TARGETS' });
      }}
      onAdjustFinalBid={(newBid) => dispatch({ type: 'ADJUST_FINAL_BID', newBid })}
      onConfirmDiscard={handleConfirmDiscard}
      currentTurnPlayer={state.currentTurnPlayer}
      legalCardIds={legalCardIds}
      roundEndResult={state.roundEndResult}
      onNextRound={handleDeal}
      trickAnimation={state.trickAnimation}
      discardFly={state.discardFly}
      botReactions={state.botReactions}
      redealPrompt={state.redealPrompt}
      onConfirmRedeal={() => {
        clearAllTimers();
        playCardSlideSound();
        dispatch({ type: 'CONFIRM_REDEAL' });
      }}
      onContinueRedeal={() => dispatch({ type: 'CONTINUE_REDEAL' })}
      gameOverResult={state.gameOverResult}
      onRestartGame={handleRestartGame}
      completedTricks={state.completedTricks}
      onConcedeGame={handleConcedeGame}
      weakTalonChoice={state.weakTalonChoice}
      onPlayWithWeakTalon={() => {
        playWhooshSweepSound();
        dispatch({ type: 'PLAY_WITH_WEAK_TALON' });
      }}
      onRedealWeakTalon={() => {
        playCardSlideSound();
        dispatch({ type: 'REDEAL_WEAK_TALON' });
      }}
      tricksTaken={state.tricksTaken}
      opponentTalonState={state.opponentTalonState}
      onConfirmOpponentTalon={handleConfirmOpponentTalon}
      allTricksByRound={state.allTricksByRound}
      currentRound={state.rounds.length + 1}
      roundPoints={state.roundPoints}
      trumpAnnouncer={state.trumpAnnouncer}
      isBiddingBlocked={Boolean(state.redealPrompt?.active || state.isAutoRedealing)}
      onRenamePlayer={(position, name) =>
        dispatch({ type: 'RENAME_PLAYER', position, name })
      }
    />
  );
};

export default App;
