import { Dispatch } from 'react';
import { Card, CompletedTrick, PlayerPosition, RoundEndResult, Suit } from '../types/game';
import { GameAction, GameState } from '../state/gameReducer';
import { createThousandDeck, sortCards } from '../utils/deck';
import { getBotReaction } from '../utils/ai';

export function registerDevHooks(
  dispatch: Dispatch<GameAction>,
  getState: () => GameState
) {
  if (!import.meta.env.DEV) return () => {};

  const win = window as unknown as Record<string, unknown>;

  win.__testWeakTalon = () => {
    const sampleTalon: Card[] = [
      { id: 'spades_9', suit: '♠', rank: '9', points: 0, suitName: 'Пики', rankName: 'Девятка', isRed: false, image: '/cards/9_spades.webp' },
      { id: 'hearts_9', suit: '♥', rank: '9', points: 0, suitName: 'Червы', rankName: 'Девятка', isRed: true, image: '/cards/9_hearts.webp' },
      { id: 'diamonds_K', suit: '♦', rank: 'K', points: 4, suitName: 'Бубны', rankName: 'Король', isRed: true, image: '/cards/K_diamonds.webp' },
    ];
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        talon: sampleTalon,
        talonRevealed: true,
        gamePhase: 'talon_reveal',
        weakTalonChoice: { points: 4, talonCards: sampleTalon, finalBid: 105 },
      },
    });
  };

  win.__testMarriageFlow = () => {
    const testHand: Card[] = [
      { id: 'clubs_K', suit: '♣', rank: 'K', points: 4, suitName: 'Трефы', rankName: 'Король', isRed: false, image: '/cards/K_clubs.webp' },
      { id: 'clubs_Q', suit: '♣', rank: 'Q', points: 3, suitName: 'Трефы', rankName: 'Дама', isRed: false, image: '/cards/Q_clubs.webp' },
      { id: 'hearts_A', suit: '♥', rank: 'A', points: 11, suitName: 'Червы', rankName: 'Туз', isRed: true, image: '/cards/A_hearts.webp' },
      { id: 'spades_A', suit: '♠', rank: 'A', points: 11, suitName: 'Пики', rankName: 'Туз', isRed: false, image: '/cards/A_spades.webp' },
    ];
    const s = getState();
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        hands: { ...s.hands, bottom: testHand },
        gamePhase: 'playing',
        currentTurnPlayer: 'bottom',
        trickCards: [],
        tricksTaken: { bottom: 0, left: 0, right: 0 },
      },
    });
  };

  win.__test4NinesDeal = (targetPos: PlayerPosition = 'left') => {
    const fullDeck = createThousandDeck();
    const allNines = fullDeck.filter((c) => c.rank === '9');
    const others = fullDeck.filter((c) => c.rank !== '9');
    const talon = others.slice(0, 3);
    const rest = others.slice(3);

    const hands = {
      bottom: targetPos === 'bottom' ? sortCards([...allNines, ...rest.slice(0, 3)]) : sortCards(rest.slice(3, 10)),
      left: targetPos === 'left' ? [...allNines, ...rest.slice(0, 3)] : rest.slice(10, 17),
      right: targetPos === 'right' ? [...allNines, ...rest.slice(0, 3)] : rest.slice(10, 17),
    };
    const s = getState();
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        hands,
        talon,
        gamePhase: 'bidding',
        redealPrompt: {
          active: true,
          reason: 'four_nines',
          player: targetPos,
          playerPos: targetPos,
          playerName: s.players[targetPos].name,
          source: 'deal',
          points: 0,
          handCards: hands[targetPos],
        },
      },
    });
  };

  win.__testTrumpBadge = (pos: PlayerPosition = 'left', suit: Suit = '♣') => {
    const s = getState();
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        activeTrump: suit,
        trumpAnnouncer: pos,
        roundPoints: { ...s.roundPoints, [pos]: s.roundPoints[pos] + 60 },
      },
    });
  };

  win.__testBarrel = (pos: PlayerPosition = 'bottom', attempts = 1) => {
    const s = getState();
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        players: {
          ...s.players,
          [pos]: { ...s.players[pos], score: 880, barrelCount: attempts },
        },
      },
    });
  };

  win.__testDumpTruck = (pos: PlayerPosition = 'bottom') => {
    const s = getState();
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        players: {
          ...s.players,
          [pos]: { ...s.players[pos], score: 0 },
        },
        botReactions:
          pos === 'left' || pos === 'right'
            ? { ...s.botReactions, [pos]: getBotReaction(pos, 'dump_truck') }
            : s.botReactions,
      },
    });
  };

  win.__testTrickHistory = (sampleTricks: CompletedTrick[] = []) => {
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: {
        completedTricks: sampleTricks,
        allTricksByRound: { 1: sampleTricks },
      },
    });
  };

  win.__testRoundEndBarrel = (mode: 'enter' | 'bump' | 'fall' | 'dump_truck' | 'win' = 'enter') => {
    const s = getState();
    const bottomName = s.players.bottom.name;
    const leftName = s.players.left.name;
    const mockResult: RoundEndResult = {
      contractor: 'bottom',
      contractValue: 120,
      contractFulfilled: mode === 'win',
      pointsEarned: { bottom: 120, left: 40, right: 30 },
      newScores: {
        bottom: mode === 'win' ? 1000 : mode === 'dump_truck' ? 0 : mode === 'fall' ? 760 : 880,
        left: mode === 'bump' ? 760 : 350,
        right: 280,
      },
      boltsGained: { bottom: false, left: false, right: false },
      dumpTrucks: { bottom: mode === 'dump_truck' },
      barrelEvents:
        mode === 'enter'
          ? [{ type: 'barrel_enter', player: 'bottom', attempts: 1, text: `${bottomName} набрал 880 очков и сел на бочку (попытка 1/3)!` }]
          : mode === 'bump'
          ? [
              { type: 'barrel_bump', player: 'bottom', targetPlayer: 'left', text: `${bottomName} сел на бочку и столкнул ${leftName}! ${leftName}: штраф -120 очков (760).` },
              { type: 'barrel_enter', player: 'bottom', attempts: 1, text: `${bottomName} на бочке: счёт зафиксирован на 880.` },
            ]
          : mode === 'fall'
          ? [{ type: 'barrel_fall', player: 'bottom', attempts: 3, text: `${bottomName} не сыграл заказ за 3 раунда и слетел с бочки! Штраф -120 очков (счёт: 760).` }]
          : mode === 'win'
          ? [{ type: 'barrel_win', player: 'bottom', text: `${bottomName} успешно сыграл заказ на 120 очков на бочке и победил в партии! 🏆` }]
          : [],
    };
    dispatch({
      type: 'DEV_PATCH_STATE',
      patch: { roundEndResult: mockResult, gamePhase: 'round_end' },
    });
  };

  return () => {
    delete win.__testWeakTalon;
    delete win.__testMarriageFlow;
    delete win.__test4NinesDeal;
    delete win.__testTrumpBadge;
    delete win.__testBarrel;
    delete win.__testDumpTruck;
    delete win.__testTrickHistory;
    delete win.__testRoundEndBarrel;
  };
}
