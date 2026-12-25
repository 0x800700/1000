import {
  BiddingState,
  Card,
  CompletedTrick,
  DiscardFlyState,
  DiscardState,
  GameOverResult,
  GamePhase,
  MarriageEvent,
  OpponentTalonState,
  Player,
  PlayerPosition,
  RedealPromptState,
  RoundEndResult,
  ScoreRound,
  SpeechEntry,
  Suit,
  TrickAnimationState,
  TrickCard,
  WeakTalonChoice,
} from '../types/game';
import { createThousandDeck, dealCards, shuffleDeck, sortCards } from '../utils/deck';
import {
  calculateConcedeScores,
  calculateRoundScores,
  checkMarriageOnPlay,
  determineTrickWinner,
  getLegalCardsToPlay,
  getMarriageTitle,
  PlayedTrickCard,
} from '../utils/rules';
import { assignBotDiscards, getBotReaction, getMarriagesInHand, pickCardsToDiscard } from '../utils/ai';

export const PLAYER_ORDER: PlayerPosition[] = ['left', 'bottom', 'right'];
export const MAX_BID = 300;
export const MAX_PLAYER_NAME_LENGTH = 18;
export const DEFAULT_PLAYER_NAMES: Record<PlayerPosition, string> = {
  left: 'Васька',
  right: 'Духовитый',
  bottom: 'Вы',
};
const STORAGE_KEY = 'thousand_game_state_v1';

export interface PendingOpponentDiscard {
  winner: 'left' | 'right';
  cardForPlayer: Card;
  cardForOtherBot: Card;
}

export interface GameState {
  gamePhase: GamePhase;
  players: Record<PlayerPosition, Player>;
  hands: Record<PlayerPosition, Card[]>;
  talon: Card[];
  talonRevealed: boolean;
  hundredStarter: PlayerPosition;
  hasDealtInitial: boolean;
  isAutoRedealing: boolean;
  activeTrump: Suit | null;
  trumpAnnouncer: PlayerPosition | null;
  marriageEvent: MarriageEvent | null;
  bidding: BiddingState;
  discardState: DiscardState;
  trickCards: TrickCard[];
  currentTurnPlayer: PlayerPosition;
  roundTrickCount: number;
  roundPoints: Record<PlayerPosition, number>;
  tricksTaken: Record<PlayerPosition, number>;
  roundEndResult: RoundEndResult | null;
  redealPrompt: RedealPromptState | null;
  gameOverResult: GameOverResult | null;
  weakTalonChoice: WeakTalonChoice | null;
  opponentTalonState: OpponentTalonState | null;
  pendingOpponentDiscard: PendingOpponentDiscard | null;
  completedTricks: CompletedTrick[];
  allTricksByRound: Record<number, CompletedTrick[]>;
  rounds: ScoreRound[];
  trickAnimation: TrickAnimationState | null;
  discardFly: DiscardFlyState;
  botReactions: Partial<Record<'left' | 'right', SpeechEntry>>;
}

export type GameAction =
  | { type: 'DEAL_ROUND'; isRedeal?: boolean; deck?: Card[] }
  | { type: 'PLACE_BID'; bidder: PlayerPosition; amount: number }
  | { type: 'PASS_BID'; bidder: PlayerPosition }
  | { type: 'RESOLVE_PLAYER_TALON' }
  | { type: 'PLAY_WITH_WEAK_TALON' }
  | { type: 'REDEAL_WEAK_TALON' }
  | { type: 'CONFIRM_OPPONENT_TALON' }
  | { type: 'COMPLETE_OPPONENT_DISCARD' }
  | { type: 'TOGGLE_DISCARD_CARD'; cardId: string }
  | { type: 'SWAP_DISCARD_TARGETS' }
  | { type: 'ADJUST_FINAL_BID'; newBid: number }
  | { type: 'START_PLAYER_DISCARD' }
  | { type: 'FINISH_PLAYER_DISCARD' }
  | { type: 'CONFIRM_REDEAL' }
  | { type: 'CONTINUE_REDEAL' }
  | { type: 'CONCEDE_ROUND' }
  | { type: 'PLAY_CARD'; player: PlayerPosition; card: Card }
  | { type: 'START_TRICK_WINNER_STAGE' }
  | { type: 'START_TRICK_COLLECT_STAGE' }
  | { type: 'COMPLETE_TRICK' }
  | { type: 'DISMISS_MARRIAGE' }
  | { type: 'CLEAR_BOT_REACTION'; botPos: 'left' | 'right' }
  | { type: 'SET_BOT_REACTION'; botPos: 'left' | 'right'; entry: SpeechEntry }
  | { type: 'RESTART_GAME'; deck?: Card[] }
  | { type: 'RENAME_PLAYER'; position: PlayerPosition; name: string }
  | { type: 'DEV_PATCH_STATE'; patch: Partial<GameState> };

export function getNextPosition(current: PlayerPosition): PlayerPosition {
  const idx = PLAYER_ORDER.indexOf(current);
  return PLAYER_ORDER[(idx + 1) % PLAYER_ORDER.length];
}

export function getNextBidder(current: PlayerPosition, passed: PlayerPosition[]): PlayerPosition {
  let next = getNextPosition(current);
  while (passed.includes(next)) {
    next = getNextPosition(next);
  }
  return next;
}

export function createInitialPlayers(
  nameOverrides?: Partial<Record<PlayerPosition, string>>
): Record<PlayerPosition, Player> {
  return {
    left: {
      id: 'p2',
      name: nameOverrides?.left || DEFAULT_PLAYER_NAMES.left,
      position: 'left',
      score: 0,
      bolts: 0,
      barrelCount: 0,
      penalties: 0,
      hand: [],
      avatar: '/avatars/vaska.webp',
      bid: undefined,
    },
    right: {
      id: 'p3',
      name: nameOverrides?.right || DEFAULT_PLAYER_NAMES.right,
      position: 'right',
      score: 0,
      bolts: 0,
      barrelCount: 0,
      penalties: 0,
      hand: [],
      avatar: '/avatars/duhovity.webp',
      bid: undefined,
    },
    bottom: {
      id: 'p1',
      name: nameOverrides?.bottom || DEFAULT_PLAYER_NAMES.bottom,
      position: 'bottom',
      score: 0,
      bolts: 0,
      barrelCount: 0,
      penalties: 0,
      hand: [],
      avatar: '/avatars/player.webp',
      bid: undefined,
    },
  };
}

function normalizeAssetPath(url: string): string {
  if (typeof url !== 'string') return url;
  return url.replace(/\.(png|jpe?g)$/i, '.webp');
}

function migrateCard(card: Card): Card {
  return {
    ...card,
    image: normalizeAssetPath(card.image),
  };
}

function migrateCompletedTrick(trick: CompletedTrick): CompletedTrick {
  return {
    ...trick,
    winningCard: migrateCard(trick.winningCard),
    cards: trick.cards.map((c) => ({ ...c, card: migrateCard(c.card) })),
  };
}

export function migrateSavedGameState(parsed: GameState): GameState {
  const players: Record<PlayerPosition, Player> = {
    left: {
      ...parsed.players.left,
      avatar: normalizeAssetPath(parsed.players.left.avatar),
      hand: Array.isArray(parsed.players.left.hand) ? parsed.players.left.hand.map(migrateCard) : [],
    },
    right: {
      ...parsed.players.right,
      avatar: normalizeAssetPath(parsed.players.right.avatar),
      hand: Array.isArray(parsed.players.right.hand) ? parsed.players.right.hand.map(migrateCard) : [],
    },
    bottom: {
      ...parsed.players.bottom,
      avatar: normalizeAssetPath(parsed.players.bottom.avatar),
      hand: Array.isArray(parsed.players.bottom.hand) ? parsed.players.bottom.hand.map(migrateCard) : [],
    },
  };

  const allTricksByRound: Record<number, CompletedTrick[]> = {};
  if (parsed.allTricksByRound && typeof parsed.allTricksByRound === 'object') {
    for (const [k, list] of Object.entries(parsed.allTricksByRound)) {
      allTricksByRound[Number(k)] = Array.isArray(list) ? list.map(migrateCompletedTrick) : [];
    }
  }

  return {
    ...parsed,
    players,
    hands: {
      bottom: (parsed.hands.bottom || []).map(migrateCard),
      left: (parsed.hands.left || []).map(migrateCard),
      right: (parsed.hands.right || []).map(migrateCard),
    },
    talon: (parsed.talon || []).map(migrateCard),
    trickCards: (parsed.trickCards || []).map((t) => ({ ...t, card: migrateCard(t.card) })),
    completedTricks: (parsed.completedTricks || []).map(migrateCompletedTrick),
    allTricksByRound,
    weakTalonChoice: parsed.weakTalonChoice
      ? {
          ...parsed.weakTalonChoice,
          talonCards: (parsed.weakTalonChoice.talonCards || []).map(migrateCard),
        }
      : null,
    opponentTalonState: parsed.opponentTalonState
      ? {
          ...parsed.opponentTalonState,
          talonCards: (parsed.opponentTalonState.talonCards || []).map(migrateCard),
        }
      : null,
    pendingOpponentDiscard: parsed.pendingOpponentDiscard
      ? {
          ...parsed.pendingOpponentDiscard,
          cardForPlayer: migrateCard(parsed.pendingOpponentDiscard.cardForPlayer),
          cardForOtherBot: migrateCard(parsed.pendingOpponentDiscard.cardForOtherBot),
        }
      : null,
    redealPrompt: parsed.redealPrompt
      ? {
          ...parsed.redealPrompt,
          talonCards: parsed.redealPrompt.talonCards?.map(migrateCard),
          handCards: parsed.redealPrompt.handCards?.map(migrateCard),
        }
      : null,
    gameOverResult: parsed.gameOverResult
      ? {
          ...parsed.gameOverResult,
          winnerAvatar: normalizeAssetPath(parsed.gameOverResult.winnerAvatar),
        }
      : null,
    trickAnimation: null,
    discardFly: { active: false },
    marriageEvent: null,
    botReactions: {},
  };
}

function buildFourNinesPrompt(
  player: PlayerPosition,
  playerName: string,
  source: 'deal' | 'discard',
  handCards: Card[]
): RedealPromptState {
  return {
    active: true,
    reason: 'four_nines',
    player,
    playerPos: player,
    playerName,
    source,
    points: 0,
    handCards,
  };
}

export function applyDealRound(
  baseState: Pick<GameState, 'players' | 'hundredStarter' | 'hasDealtInitial' | 'allTricksByRound' | 'rounds'>,
  options: { isRedeal?: boolean; deck?: Card[] } = {}
): GameState {
  const { isRedeal = false, deck } = options;
  const shuffled = deck || shuffleDeck(createThousandDeck());
  const dealt = dealCards(shuffled);

  const starter =
    !baseState.hasDealtInitial || isRedeal
      ? baseState.hundredStarter
      : getNextPosition(baseState.hundredStarter);

  const firstBidder = getNextPosition(starter);
  const isStarterOnBarrel = baseState.players[starter].barrelCount > 0;
  const initialBid = isStarterOnBarrel ? 120 : 100;
  const starterSpeech: SpeechEntry = isStarterOnBarrel
    ? { text: '120! (На бочке)', tone: 'barrel' }
    : { text: '100!', tone: 'bid' };

  const hands: Record<PlayerPosition, Card[]> = {
    bottom: sortCards(dealt.playerHand),
    left: dealt.leftHand,
    right: dealt.rightHand,
  };

  const countNines = (hand: Card[]) => hand.filter((c) => c.rank === '9').length;
  const sumPoints = (hand: Card[]) => hand.reduce((acc, c) => acc + c.points, 0);

  const playerNines = countNines(dealt.playerHand);
  const leftNines = countNines(dealt.leftHand);
  const rightNines = countNines(dealt.rightHand);
  const playerPoints = sumPoints(dealt.playerHand);
  const leftPoints = sumPoints(dealt.leftHand);
  const rightPoints = sumPoints(dealt.rightHand);

  let redealPrompt: RedealPromptState | null = null;
  let isAutoRedealing = false;
  const speeches: Partial<Record<PlayerPosition, SpeechEntry>> = { [starter]: starterSpeech };

  if (playerNines === 4) {
    redealPrompt = buildFourNinesPrompt('bottom', baseState.players.bottom.name, 'deal', hands.bottom);
  } else if (leftNines === 4) {
    redealPrompt = buildFourNinesPrompt('left', baseState.players.left.name, 'deal', hands.left);
  } else if (rightNines === 4) {
    redealPrompt = buildFourNinesPrompt('right', baseState.players.right.name, 'deal', hands.right);
  } else if (playerPoints < 9) {
    redealPrompt = {
      active: true,
      reason: 'weak_hand',
      player: 'bottom',
      playerPos: 'bottom',
      playerName: baseState.players.bottom.name,
      source: 'deal',
      points: playerPoints,
      handCards: hands.bottom,
    };
  } else if (leftPoints < 9) {
    isAutoRedealing = true;
    speeches.left = { text: `На руках всего ${leftPoints} очков! Пересдача!`, tone: 'loss' };
  } else if (rightPoints < 9) {
    isAutoRedealing = true;
    speeches.right = { text: `На руках всего ${rightPoints} очков! Пересдача!`, tone: 'loss' };
  }

  return {
    gamePhase: 'bidding',
    players: {
      left: { ...baseState.players.left, bid: starter === 'left' ? initialBid : undefined },
      right: { ...baseState.players.right, bid: starter === 'right' ? initialBid : undefined },
      bottom: { ...baseState.players.bottom, bid: starter === 'bottom' ? initialBid : undefined },
    },
    hands,
    talon: dealt.talon,
    talonRevealed: false,
    hundredStarter: starter,
    hasDealtInitial: true,
    isAutoRedealing,
    activeTrump: null,
    trumpAnnouncer: null,
    marriageEvent: null,
    bidding: {
      currentBid: initialBid,
      highestBidder: starter,
      activeBidder: firstBidder,
      passedPlayers: [],
      speeches,
    },
    discardState: {
      selectedCardIds: [],
      finalBid: initialBid,
    },
    trickCards: [],
    currentTurnPlayer: 'bottom',
    roundTrickCount: 0,
    roundPoints: { bottom: 0, left: 0, right: 0 },
    tricksTaken: { bottom: 0, left: 0, right: 0 },
    roundEndResult: null,
    redealPrompt,
    gameOverResult: null,
    weakTalonChoice: null,
    opponentTalonState: null,
    pendingOpponentDiscard: null,
    completedTricks: [],
    allTricksByRound: baseState.allTricksByRound,
    rounds: baseState.rounds,
    trickAnimation: null,
    discardFly: { active: false },
    botReactions: {},
  };
}

function applyBiddingWon(state: GameState, winner: PlayerPosition, finalBid: number): GameState {
  const talonPoints = state.talon.reduce((sum, c) => sum + c.points, 0);
  const speeches: Partial<Record<PlayerPosition, SpeechEntry>> = {
    ...state.bidding.speeches,
    [winner]: { text: 'Забираю прикуп!', tone: 'win' },
  };

  let opponentTalonState: OpponentTalonState | null = null;
  if (winner !== 'bottom') {
    const botHand = state.hands[winner];
    const combinedHand = [...botHand, ...state.talon];
    const botHasMarriage =
      getMarriagesInHand(combinedHand).length > 0 ||
      combinedHand.filter((c) => c.rank === 'A').length === 4;
    const isWeak = talonPoints <= 9;

    opponentTalonState = {
      winner,
      winnerName: state.players[winner].name,
      finalBid,
      points: talonPoints,
      talonCards: state.talon,
      isWeakTalon: isWeak,
      botHasMarriage,
    };

    if (isWeak && !botHasMarriage) {
      speeches[winner] = { text: `В прикупе всего ${talonPoints} очков! Пересдача!`, tone: 'loss' };
    } else if (isWeak && botHasMarriage) {
      speeches[winner] = {
        text: `В прикупе всего ${talonPoints} очков, но у меня марьяж — играем!`,
        tone: 'bid',
      };
    }
  }

  return {
    ...state,
    gamePhase: 'talon_reveal',
    talonRevealed: true,
    bidding: {
      ...state.bidding,
      highestBidder: winner,
      currentBid: finalBid,
      speeches,
    },
    players: {
      ...state.players,
      [winner]: { ...state.players[winner], bid: finalBid },
    },
    opponentTalonState,
  };
}

export function createInitialGameState(deck?: Card[]): GameState {
  return applyDealRound(
    {
      players: createInitialPlayers(),
      hundredStarter: 'left',
      hasDealtInitial: false,
      allTricksByRound: {},
      rounds: [],
    },
    { isRedeal: false, deck }
  );
}

export function loadSavedGameState(): GameState {
  if (typeof window === 'undefined') {
    return createInitialGameState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.players || !parsed.hands || !parsed.bidding) {
      return createInitialGameState();
    }
    return migrateSavedGameState(parsed);
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState) {
  if (typeof window === 'undefined') return;
  try {
    // Не сохраняем промежуточное состояние полета карт
    if (state.trickAnimation || state.discardFly.active) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'DEAL_ROUND':
      return applyDealRound(state, { isRedeal: action.isRedeal, deck: action.deck });

    case 'RESTART_GAME': {
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      const preservedNames: Partial<Record<PlayerPosition, string>> = {
        left: state.players.left.name,
        right: state.players.right.name,
        bottom: state.players.bottom.name,
      };
      return applyDealRound(
        {
          players: createInitialPlayers(preservedNames),
          hundredStarter: 'left',
          hasDealtInitial: false,
          allTricksByRound: {},
          rounds: [],
        },
        { isRedeal: false, deck: action.deck }
      );
    }

    case 'RENAME_PLAYER': {
      const cleaned = action.name.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
      if (!cleaned) return state;
      const pos = action.position;
      if (state.players[pos].name === cleaned) return state;

      return {
        ...state,
        players: {
          ...state.players,
          [pos]: {
            ...state.players[pos],
            name: cleaned,
          },
        },
        trickCards: state.trickCards.map((t) =>
          t.playerId === pos ? { ...t, playerName: cleaned } : t
        ),
        opponentTalonState:
          state.opponentTalonState && state.opponentTalonState.winner === pos
            ? { ...state.opponentTalonState, winnerName: cleaned }
            : state.opponentTalonState,
        redealPrompt:
          state.redealPrompt && state.redealPrompt.player === pos
            ? { ...state.redealPrompt, playerName: cleaned }
            : state.redealPrompt,
        marriageEvent:
          state.marriageEvent && state.marriageEvent.position === pos
            ? { ...state.marriageEvent, player: cleaned }
            : state.marriageEvent,
        gameOverResult:
          state.gameOverResult && state.gameOverResult.winner === pos
            ? { ...state.gameOverResult, winnerName: cleaned }
            : state.gameOverResult,
      };
    }

    case 'PLACE_BID': {
      const { bidder, amount } = action;
      if (state.gamePhase !== 'bidding') return state;
      if (state.redealPrompt?.active || state.isAutoRedealing) return state;
      if (state.bidding.activeBidder !== bidder) return state;
      if (state.bidding.passedPlayers.includes(bidder)) return state;

      const isOnBarrel = state.players[bidder].barrelCount > 0;
      const minBid = Math.max(state.bidding.currentBid + 5, isOnBarrel ? 120 : 100);
      const effectiveBid = Math.min(MAX_BID, Math.max(minBid, amount));

      const remainingNonPassed = PLAYER_ORDER.filter(
        (p) => !state.bidding.passedPlayers.includes(p) && p !== bidder
      );

      if (remainingNonPassed.length === 0) {
        return applyBiddingWon(state, bidder, effectiveBid);
      }

      const nextBidder = getNextBidder(bidder, state.bidding.passedPlayers);
      const speech: SpeechEntry =
        isOnBarrel && effectiveBid === 120
          ? { text: '120! (На бочке)', tone: 'barrel' }
          : { text: `${effectiveBid}!`, tone: 'bid' };

      return {
        ...state,
        bidding: {
          ...state.bidding,
          currentBid: effectiveBid,
          highestBidder: bidder,
          activeBidder: nextBidder,
          speeches: {
            ...state.bidding.speeches,
            [bidder]: speech,
          },
        },
        players: {
          ...state.players,
          [bidder]: { ...state.players[bidder], bid: effectiveBid },
        },
      };
    }

    case 'PASS_BID': {
      const { bidder } = action;
      if (state.gamePhase !== 'bidding') return state;
      if (state.redealPrompt?.active || state.isAutoRedealing) return state;
      if (state.bidding.activeBidder !== bidder) return state;
      if (state.bidding.passedPlayers.includes(bidder)) return state;

      const updatedPassed = [...state.bidding.passedPlayers, bidder];
      const nextPlayers = {
        ...state.players,
        [bidder]: { ...state.players[bidder], bid: 'pass' as const },
      };

      if (updatedPassed.length >= 2) {
        return applyBiddingWon(
          {
            ...state,
            players: nextPlayers,
            bidding: { ...state.bidding, passedPlayers: updatedPassed },
          },
          state.bidding.highestBidder,
          state.bidding.currentBid
        );
      }

      const speech: SpeechEntry =
        bidder === 'bottom'
          ? { text: 'Пас', tone: 'pass' }
          : getBotReaction(bidder, 'pass');

      return {
        ...state,
        players: nextPlayers,
        bidding: {
          ...state.bidding,
          passedPlayers: updatedPassed,
          activeBidder: getNextBidder(bidder, updatedPassed),
          speeches: {
            ...state.bidding.speeches,
            [bidder]: speech,
          },
        },
      };
    }

    case 'RESOLVE_PLAYER_TALON': {
      if (state.gamePhase !== 'talon_reveal') return state;
      if (state.bidding.highestBidder !== 'bottom') return state;
      if (state.weakTalonChoice) return state;

      const talonPoints = state.talon.reduce((sum, c) => sum + c.points, 0);
      if (talonPoints <= 9) {
        return {
          ...state,
          weakTalonChoice: {
            points: talonPoints,
            talonCards: state.talon,
            finalBid: state.bidding.currentBid,
          },
        };
      }

      return {
        ...state,
        gamePhase: 'discarding',
        hands: {
          ...state.hands,
          bottom: sortCards([...state.hands.bottom, ...state.talon]),
        },
        discardState: {
          selectedCardIds: [],
          finalBid: state.bidding.currentBid,
        },
      };
    }

    case 'PLAY_WITH_WEAK_TALON': {
      if (!state.weakTalonChoice) return state;
      const finalBid = state.weakTalonChoice.finalBid;
      return {
        ...state,
        weakTalonChoice: null,
        gamePhase: 'discarding',
        hands: {
          ...state.hands,
          bottom: sortCards([...state.hands.bottom, ...state.talon]),
        },
        bidding: {
          ...state.bidding,
          highestBidder: 'bottom',
        },
        discardState: {
          selectedCardIds: [],
          finalBid,
        },
      };
    }

    case 'REDEAL_WEAK_TALON': {
      if (!state.weakTalonChoice) return state;
      return {
        ...state,
        weakTalonChoice: null,
        isAutoRedealing: true,
        bidding: {
          ...state.bidding,
          speeches: {
            ...state.bidding.speeches,
            bottom: { text: 'В прикупе мало очков. Пересдаем!', tone: 'loss' },
          },
        },
      };
    }

    case 'CONFIRM_OPPONENT_TALON': {
      if (!state.opponentTalonState) return state;
      const { winner, finalBid, isWeakTalon, botHasMarriage, talonCards } = state.opponentTalonState;
      if (winner === 'bottom') return state;

      if (isWeakTalon && !botHasMarriage) {
        return applyDealRound(state, { isRedeal: true });
      }

      const combinedBotHand = [...state.hands[winner], ...talonCards];
      const keepSuits = getMarriagesInHand(combinedBotHand).map((m) => m.suit);
      const [discard1, discard2] = pickCardsToDiscard(combinedBotHand, keepSuits);
      const { cardForPlayer, cardForOtherBot } = assignBotDiscards(
        discard1,
        discard2,
        winner,
        state.players
      );
      const updatedBotHand = combinedBotHand.filter(
        (c) => c.id !== discard1.id && c.id !== discard2.id
      );

      return {
        ...state,
        opponentTalonState: null,
        gamePhase: 'discarding',
        hands: {
          ...state.hands,
          [winner]: updatedBotHand,
        },
        discardState: {
          selectedCardIds: [],
          finalBid,
        },
        pendingOpponentDiscard: {
          winner,
          cardForPlayer,
          cardForOtherBot,
        },
        discardFly: {
          active: true,
          botSource: winner,
          receivedCard: cardForPlayer,
        },
      };
    }

    case 'COMPLETE_OPPONENT_DISCARD': {
      if (!state.pendingOpponentDiscard) return state;
      const { winner, cardForPlayer, cardForOtherBot } = state.pendingOpponentDiscard;
      const otherBot: 'left' | 'right' = winner === 'left' ? 'right' : 'left';

      const finalPlayerHand = sortCards([...state.hands.bottom, cardForPlayer]);
      const finalOtherBotHand = [...state.hands[otherBot], cardForOtherBot];
      const nextHands: Record<PlayerPosition, Card[]> = {
        ...state.hands,
        bottom: finalPlayerHand,
        [otherBot]: finalOtherBotHand,
      };

      const fourNinesHolder = PLAYER_ORDER.find(
        (pos) => nextHands[pos].filter((c) => c.rank === '9').length === 4
      );

      if (fourNinesHolder) {
        return {
          ...state,
          hands: nextHands,
          pendingOpponentDiscard: null,
          discardFly: { active: false },
          redealPrompt: buildFourNinesPrompt(
            fourNinesHolder,
            state.players[fourNinesHolder].name,
            'discard',
            nextHands[fourNinesHolder]
          ),
        };
      }

      return {
        ...state,
        hands: nextHands,
        pendingOpponentDiscard: null,
        discardFly: { active: false },
        bidding: { ...state.bidding, speeches: {} },
        gamePhase: 'playing',
        currentTurnPlayer: winner,
      };
    }

    case 'TOGGLE_DISCARD_CARD': {
      if (state.gamePhase !== 'discarding' || state.bidding.highestBidder !== 'bottom') {
        return state;
      }
      if (state.discardFly.active) return state;
      const already = state.discardState.selectedCardIds.includes(action.cardId);
      if (already) {
        return {
          ...state,
          discardState: {
            ...state.discardState,
            selectedCardIds: state.discardState.selectedCardIds.filter((id) => id !== action.cardId),
          },
        };
      }
      if (state.discardState.selectedCardIds.length >= 2) return state;
      return {
        ...state,
        discardState: {
          ...state.discardState,
          selectedCardIds: [...state.discardState.selectedCardIds, action.cardId],
        },
      };
    }

    case 'SWAP_DISCARD_TARGETS': {
      if (state.gamePhase !== 'discarding' || state.bidding.highestBidder !== 'bottom') {
        return state;
      }
      if (state.discardFly.active || state.discardState.selectedCardIds.length !== 2) {
        return state;
      }
      const [first, second] = state.discardState.selectedCardIds;
      return {
        ...state,
        discardState: {
          ...state.discardState,
          selectedCardIds: [second, first],
        },
      };
    }

    case 'ADJUST_FINAL_BID': {
      const isPlayerOnBarrel = state.players.bottom.barrelCount > 0;
      const minAllowed = isPlayerOnBarrel ? Math.max(120, state.bidding.currentBid) : state.bidding.currentBid;
      const clamped = Math.min(MAX_BID, Math.max(minAllowed, action.newBid));
      return {
        ...state,
        discardState: {
          ...state.discardState,
          finalBid: clamped,
        },
      };
    }

    case 'START_PLAYER_DISCARD': {
      if (state.gamePhase !== 'discarding' || state.bidding.highestBidder !== 'bottom') return state;
      if (state.discardFly.active || state.discardState.selectedCardIds.length !== 2) return state;

      // Сохраняем порядок выбора игрока: 1-я карта -> Ваське, 2-я -> Духовитому
      const discarded = state.discardState.selectedCardIds
        .map((id) => state.hands.bottom.find((c) => c.id === id))
        .filter((c): c is Card => Boolean(c));
      if (discarded.length !== 2) return state;

      return {
        ...state,
        discardFly: {
          active: true,
          playerDiscardLeft: discarded[0],
          playerDiscardRight: discarded[1],
        },
      };
    }

    case 'FINISH_PLAYER_DISCARD': {
      if (!state.discardFly.active || !state.discardFly.playerDiscardLeft || !state.discardFly.playerDiscardRight) {
        return state;
      }
      const leftCard = state.discardFly.playerDiscardLeft;
      const rightCard = state.discardFly.playerDiscardRight;
      const remainingPlayerHand = state.hands.bottom.filter(
        (c) => c.id !== leftCard.id && c.id !== rightCard.id
      );
      const newLeftHand = [...state.hands.left, leftCard];
      const newRightHand = [...state.hands.right, rightCard];
      const nextHands: Record<PlayerPosition, Card[]> = {
        bottom: remainingPlayerHand,
        left: newLeftHand,
        right: newRightHand,
      };

      const botWithFourNines = (['left', 'right'] as const).find(
        (pos) => nextHands[pos].filter((c) => c.rank === '9').length === 4
      );

      if (botWithFourNines) {
        return {
          ...state,
          hands: nextHands,
          discardFly: { active: false },
          redealPrompt: buildFourNinesPrompt(
            botWithFourNines,
            state.players[botWithFourNines].name,
            'discard',
            nextHands[botWithFourNines]
          ),
        };
      }

      return {
        ...state,
        hands: nextHands,
        discardFly: { active: false },
        players: {
          ...state.players,
          bottom: { ...state.players.bottom, bid: state.discardState.finalBid },
        },
        bidding: { ...state.bidding, speeches: {} },
        gamePhase: 'playing',
        currentTurnPlayer: 'bottom',
      };
    }

    case 'CONFIRM_REDEAL':
      return applyDealRound(state, { isRedeal: true });

    case 'CONTINUE_REDEAL': {
      if (!state.redealPrompt) return state;
      const isFromDiscard = state.redealPrompt.source === 'discard';
      const contractor = state.bidding.highestBidder;
      if (!isFromDiscard) {
        return { ...state, redealPrompt: null };
      }
      return {
        ...state,
        redealPrompt: null,
        players: {
          ...state.players,
          [contractor]: {
            ...state.players[contractor],
            bid:
              contractor === 'bottom'
                ? state.discardState.finalBid
                : state.players[contractor].bid || state.bidding.currentBid,
          },
        },
        bidding: { ...state.bidding, speeches: {} },
        gamePhase: 'playing',
        currentTurnPlayer: contractor,
      };
    }

    case 'CONCEDE_ROUND': {
      if (state.gamePhase !== 'discarding' || state.bidding.highestBidder !== 'bottom') {
        return state;
      }
      const contractValue = state.discardState.finalBid || state.bidding.currentBid;
      const result = calculateConcedeScores({
        players: state.players,
        contractor: 'bottom',
        contractValue,
      });

      const deltas: Record<PlayerPosition, number> = {
        bottom: result.newScores.bottom - state.players.bottom.score,
        left: result.newScores.left - state.players.left.score,
        right: result.newScores.right - state.players.right.score,
      };

      const nextRounds: ScoreRound[] = [
        ...state.rounds,
        {
          round: state.rounds.length + 1,
          scores: result.newScores,
          deltas,
          contracts: {
            player: state.players.bottom.name,
            value: contractValue,
            fulfilled: false,
          },
        },
      ];

      const updatedPlayers: Record<PlayerPosition, Player> = {
        bottom: {
          ...state.players.bottom,
          score: result.newScores.bottom,
          barrelCount: result.newBarrelCounts.bottom,
          penalties: state.players.bottom.penalties + 1,
        },
        left: {
          ...state.players.left,
          score: result.newScores.left,
          barrelCount: result.newBarrelCounts.left,
        },
        right: {
          ...state.players.right,
          score: result.newScores.right,
          barrelCount: result.newBarrelCounts.right,
        },
      };

      const reactions: Partial<Record<'left' | 'right', SpeechEntry>> = {};
      result.barrelEvents.forEach((ev) => {
        if (ev.player === 'left' || ev.player === 'right') {
          if (ev.type === 'barrel_enter' || ev.type === 'barrel_bump' || ev.type === 'barrel_fall') {
            reactions[ev.player] = getBotReaction(ev.player, ev.type);
          }
        }
      });
      if (result.dumpTrucks.left) reactions.left = getBotReaction('left', 'dump_truck');
      if (result.dumpTrucks.right) reactions.right = getBotReaction('right', 'dump_truck');

      const dealtState = applyDealRound(
        {
          players: updatedPlayers,
          hundredStarter: state.hundredStarter,
          hasDealtInitial: true,
          allTricksByRound: state.allTricksByRound,
          rounds: nextRounds,
        },
        { isRedeal: false }
      );

      return {
        ...dealtState,
        botReactions: reactions,
      };
    }

    case 'PLAY_CARD': {
      const { player, card } = action;
      if (state.gamePhase !== 'playing') return state;
      if (state.currentTurnPlayer !== player) return state;
      if (state.trickCards.length >= 3) return state;
      if (state.trickCards.some((t) => t.playerId === player)) return state;

      const hand = state.hands[player];
      if (!hand.some((c) => c.id === card.id)) return state;

      const leadCard = state.trickCards[0]?.card || null;
      const legalCards = getLegalCardsToPlay(hand, leadCard, state.activeTrump);
      if (!legalCards.some((c) => c.id === card.id)) return state;

      let activeTrump = state.activeTrump;
      let trumpAnnouncer = state.trumpAnnouncer;
      let marriageEvent = state.marriageEvent;
      const roundPoints = { ...state.roundPoints };
      const botReactions = { ...state.botReactions };

      if (state.trickCards.length === 0) {
        const hasTakenTricks = (state.tricksTaken[player] || 0) > 0;
        const marriage = checkMarriageOnPlay(hand, card, true, hasTakenTricks);
        if (marriage) {
          activeTrump = marriage.suit;
          trumpAnnouncer = player;
          marriageEvent = {
            player: state.players[player].name,
            position: player,
            suit: marriage.suit,
            points: marriage.points,
            title: getMarriageTitle(marriage.suit, marriage.isAcesMarriage),
            isAces: marriage.isAcesMarriage,
          };
          roundPoints[player] += marriage.points;

          if (player === 'bottom') {
            botReactions.left = getBotReaction('left', 'marriage');
            botReactions.right = getBotReaction('right', 'marriage');
          } else {
            const otherBot = player === 'left' ? 'right' : 'left';
            botReactions[otherBot] = getBotReaction(otherBot, 'marriage');
          }
        }
      }

      const newTrickCard: TrickCard = {
        playerId: player,
        playerName: state.players[player].name,
        card,
        rotation:
          player === 'bottom'
            ? (Math.random() - 0.5) * 4
            : player === 'left'
            ? -8 + (Math.random() - 0.5) * 4
            : 8 + (Math.random() - 0.5) * 4,
        offsetX: player === 'bottom' ? 0 : player === 'left' ? -115 : 115,
        offsetY: player === 'bottom' ? 18 : player === 'left' ? 0 : -6,
      };

      const nextTrickCards = [...state.trickCards, newTrickCard];
      const nextTurnPlayer = nextTrickCards.length < 3 ? getNextPosition(player) : state.currentTurnPlayer;

      return {
        ...state,
        hands: {
          ...state.hands,
          [player]: hand.filter((c) => c.id !== card.id),
        },
        activeTrump,
        trumpAnnouncer,
        marriageEvent,
        roundPoints,
        botReactions,
        trickCards: nextTrickCards,
        currentTurnPlayer: nextTurnPlayer,
      };
    }

    case 'START_TRICK_WINNER_STAGE': {
      if (state.gamePhase !== 'playing' || state.trickCards.length < 3) return state;

      const playedCards: PlayedTrickCard[] = state.trickCards.map((t) => ({
        playerId: t.playerId,
        playerName: t.playerName,
        card: t.card,
      }));
      const winningPlay = determineTrickWinner(playedCards, state.activeTrump);
      const points = state.trickCards.reduce((acc, t) => acc + t.card.points, 0);
      const winnerPos = winningPlay.playerId;

      const botReactions = { ...state.botReactions };
      if (winnerPos === 'left' || winnerPos === 'right') {
        botReactions[winnerPos] = getBotReaction(winnerPos, points >= 20 ? 'win_big' : 'win_normal');
      }
      const loserHigh = playedCards.find(
        (p) =>
          p.playerId !== winnerPos &&
          p.playerId !== 'bottom' &&
          (p.card.rank === 'A' || p.card.rank === '10')
      );
      if (loserHigh && (loserHigh.playerId === 'left' || loserHigh.playerId === 'right')) {
        botReactions[loserHigh.playerId] = getBotReaction(loserHigh.playerId, 'loss_heavy');
      }

      return {
        ...state,
        botReactions,
        trickAnimation: {
          stage: 'winner_revealed',
          winnerPos,
          winningCardId: winningPlay.card.id,
          points,
        },
      };
    }

    case 'START_TRICK_COLLECT_STAGE': {
      if (!state.trickAnimation) return state;
      return {
        ...state,
        trickAnimation: { ...state.trickAnimation, stage: 'collecting' },
      };
    }

    case 'COMPLETE_TRICK': {
      if (state.gamePhase !== 'playing' || state.trickCards.length < 3) return state;

      const playedCards: PlayedTrickCard[] = state.trickCards.map((t) => ({
        playerId: t.playerId,
        playerName: t.playerName,
        card: t.card,
      }));
      const winningPlay = determineTrickWinner(playedCards, state.activeTrump);
      const points = state.trickCards.reduce((acc, t) => acc + t.card.points, 0);
      const winnerPos = winningPlay.playerId;

      const nextRoundPoints = {
        ...state.roundPoints,
        [winnerPos]: state.roundPoints[winnerPos] + points,
      };
      const nextTricksTaken = {
        ...state.tricksTaken,
        [winnerPos]: state.tricksTaken[winnerPos] + 1,
      };
      const nextTrickCount = state.roundTrickCount + 1;

      const newTrick: CompletedTrick = {
        trickNumber: nextTrickCount,
        winnerPos,
        winnerName: state.players[winnerPos].name,
        winningCard: winningPlay.card,
        points,
        cards: state.trickCards.map((t) => ({
          playerId: t.playerId,
          playerName: t.playerName,
          card: t.card,
          isWinningCard: t.card.id === winningPlay.card.id,
        })),
        activeTrump: state.activeTrump,
      };

      const roundNum = state.rounds.length + 1;
      const nextCompletedTricks = [...state.completedTricks, newTrick];
      const nextAllTricksByRound = {
        ...state.allTricksByRound,
        [roundNum]: [...(state.allTricksByRound[roundNum] || []), newTrick],
      };

      const isRoundOver =
        nextTrickCount >= 8 ||
        state.hands.bottom.length === 0 ||
        state.hands.left.length === 0 ||
        state.hands.right.length === 0;

      if (!isRoundOver) {
        return {
          ...state,
          trickAnimation: null,
          trickCards: [],
          roundPoints: nextRoundPoints,
          tricksTaken: nextTricksTaken,
          roundTrickCount: nextTrickCount,
          completedTricks: nextCompletedTricks,
          allTricksByRound: nextAllTricksByRound,
          currentTurnPlayer: winnerPos,
        };
      }

      const contractor = state.bidding.highestBidder;
      const contractValue = state.discardState.finalBid;

      const scoringResult = calculateRoundScores({
        players: state.players,
        contractor,
        contractValue,
        earnedPoints: nextRoundPoints,
        tricksTaken: nextTricksTaken,
      });

      const updatedPlayers: Record<PlayerPosition, Player> = {
        bottom: {
          ...state.players.bottom,
          score: scoringResult.newScores.bottom,
          bolts: scoringResult.newBolts.bottom,
          barrelCount: scoringResult.newBarrelCounts.bottom,
        },
        left: {
          ...state.players.left,
          score: scoringResult.newScores.left,
          bolts: scoringResult.newBolts.left,
          barrelCount: scoringResult.newBarrelCounts.left,
        },
        right: {
          ...state.players.right,
          score: scoringResult.newScores.right,
          bolts: scoringResult.newBolts.right,
          barrelCount: scoringResult.newBarrelCounts.right,
        },
      };

      const deltas: Record<PlayerPosition, number> = {
        bottom: scoringResult.newScores.bottom - state.players.bottom.score,
        left: scoringResult.newScores.left - state.players.left.score,
        right: scoringResult.newScores.right - state.players.right.score,
      };

      const nextRounds: ScoreRound[] = [
        ...state.rounds,
        {
          round: state.rounds.length + 1,
          scores: scoringResult.newScores,
          deltas,
          contracts: {
            player: updatedPlayers[contractor].name,
            value: contractValue,
            fulfilled: scoringResult.contractFulfilled,
          },
        },
      ];

      const reactions = { ...state.botReactions };
      scoringResult.barrelEvents.forEach((ev) => {
        if (ev.player === 'left' || ev.player === 'right') {
          if (ev.type === 'barrel_enter' || ev.type === 'barrel_fall' || ev.type === 'barrel_bump') {
            reactions[ev.player] = getBotReaction(ev.player, ev.type);
          }
        }
        if (ev.targetPlayer === 'left' || ev.targetPlayer === 'right') {
          reactions[ev.targetPlayer] = getBotReaction(ev.targetPlayer, 'barrel_fall');
        }
      });
      if (scoringResult.dumpTrucks.left) reactions.left = getBotReaction('left', 'dump_truck');
      if (scoringResult.dumpTrucks.right) reactions.right = getBotReaction('right', 'dump_truck');

      if (scoringResult.overallWinner) {
        const winner = scoringResult.overallWinner;
        return {
          ...state,
          trickAnimation: null,
          trickCards: [],
          roundPoints: nextRoundPoints,
          tricksTaken: nextTricksTaken,
          roundTrickCount: nextTrickCount,
          completedTricks: nextCompletedTricks,
          allTricksByRound: nextAllTricksByRound,
          players: updatedPlayers,
          rounds: nextRounds,
          botReactions: reactions,
          gameOverResult: {
            winner,
            winnerName: updatedPlayers[winner].name,
            winnerAvatar: updatedPlayers[winner].avatar,
            finalScores: scoringResult.newScores,
            roundsCount: nextRounds.length,
          },
          gamePhase: 'game_over',
        };
      }

      return {
        ...state,
        trickAnimation: null,
        trickCards: [],
        roundPoints: nextRoundPoints,
        tricksTaken: nextTricksTaken,
        roundTrickCount: nextTrickCount,
        completedTricks: nextCompletedTricks,
        allTricksByRound: nextAllTricksByRound,
        players: updatedPlayers,
        rounds: nextRounds,
        botReactions: reactions,
        roundEndResult: {
          contractor,
          contractValue,
          contractFulfilled: scoringResult.contractFulfilled,
          pointsEarned: nextRoundPoints,
          newScores: scoringResult.newScores,
          boltsGained: scoringResult.boltsGained,
          dumpTrucks: scoringResult.dumpTrucks,
          barrelEvents: scoringResult.barrelEvents,
        },
        gamePhase: 'round_end',
      };
    }

    case 'DISMISS_MARRIAGE':
      return { ...state, marriageEvent: null };

    case 'SET_BOT_REACTION':
      return {
        ...state,
        botReactions: {
          ...state.botReactions,
          [action.botPos]: action.entry,
        },
      };

    case 'CLEAR_BOT_REACTION':
      return {
        ...state,
        botReactions: {
          ...state.botReactions,
          [action.botPos]: undefined,
        },
      };

    case 'DEV_PATCH_STATE':
      return {
        ...state,
        ...action.patch,
      };

    default:
      return state;
  }
}
