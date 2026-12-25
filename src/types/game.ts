export type Suit = '♠' | '♣' | '♦' | '♥';
export type Rank = '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  points: number;
  suitName: string;
  rankName: string;
  isRed: boolean;
  image: string;
}

export type PlayerPosition = 'bottom' | 'left' | 'right';

export interface Player {
  id: string;
  name: string;
  position: PlayerPosition;
  score: number;
  bolts: number; // 0..3
  barrelCount: number; // 0 = не на бочке, 1..3 = попытка
  penalties: number; // штрафы / росписи
  hand: Card[];
  avatar: string;
  bid?: number | 'pass';
}

export type GamePhase =
  | 'bidding'          // Торговля за прикуп
  | 'talon_reveal'     // Вскрытие прикупа
  | 'discarding'       // Снос 2 карт соперникам и повышение ставки
  | 'playing'          // Розыгрыш взяток
  | 'round_end'        // Подведение итогов раунда
  | 'game_over';       // Завершение всей игры (кто-то набрал 1000 очков)

export type SpeechTone = 'neutral' | 'bid' | 'pass' | 'win' | 'loss' | 'barrel';

export interface SpeechEntry {
  text: string;
  tone: SpeechTone;
}

export interface BiddingState {
  currentBid: number;
  highestBidder: PlayerPosition;
  activeBidder: PlayerPosition;
  passedPlayers: PlayerPosition[];
  speeches: Partial<Record<PlayerPosition, SpeechEntry>>;
}

export interface DiscardState {
  selectedCardIds: string[];
  finalBid: number;
}

export interface TrickCard {
  playerId: PlayerPosition;
  playerName: string;
  card: Card;
  rotation: number;
  offsetX: number;
  offsetY: number;
}

export interface MarriageEvent {
  player: string;
  position: PlayerPosition;
  suit: Suit;
  points: number;
  title: string;
  isAces?: boolean;
}

export interface OpponentTalonState {
  winner: PlayerPosition;
  winnerName: string;
  finalBid: number;
  points: number;
  talonCards: Card[];
  isWeakTalon?: boolean;
  botHasMarriage?: boolean;
}

export interface RedealPromptState {
  active: boolean;
  reason: 'four_nines' | 'weak_talon' | 'weak_hand';
  points?: number;
  player: PlayerPosition;
  playerPos?: PlayerPosition;
  playerName?: string;
  source?: 'deal' | 'discard';
  talonCards?: Card[];
  handCards?: Card[];
}

export interface WeakTalonChoice {
  points: number;
  talonCards: Card[];
  finalBid: number;
}

export interface CompletedTrickCard {
  playerId: PlayerPosition;
  playerName: string;
  card: Card;
  isWinningCard: boolean;
}

export interface CompletedTrick {
  trickNumber: number;
  winnerPos: PlayerPosition;
  winnerName: string;
  winningCard: Card;
  points: number;
  cards: CompletedTrickCard[];
  activeTrump: Suit | null;
}

export interface GameOverResult {
  winner: PlayerPosition;
  winnerName: string;
  winnerAvatar: string;
  finalScores: Record<PlayerPosition, number>;
  roundsCount: number;
}

export interface ScoreRound {
  round: number;
  scores: Record<PlayerPosition, number>;
  deltas?: Record<PlayerPosition, number>;
  contracts?: {
    player: string;
    value: number;
    fulfilled: boolean;
  };
}

export interface BarrelEvent {
  type: 'barrel_enter' | 'barrel_bump' | 'barrel_fall' | 'barrel_attempt' | 'barrel_win';
  player: PlayerPosition;
  targetPlayer?: PlayerPosition;
  attempts?: number;
  text: string;
}

export interface RoundEndResult {
  contractor: PlayerPosition;
  contractValue: number;
  contractFulfilled: boolean;
  pointsEarned: Record<PlayerPosition, number>;
  newScores: Record<PlayerPosition, number>;
  boltsGained: Record<PlayerPosition, boolean>;
  dumpTrucks?: Partial<Record<PlayerPosition, boolean>>;
  barrelEvents?: BarrelEvent[];
}

export interface TrickAnimationState {
  stage: 'winner_revealed' | 'collecting';
  winnerPos: PlayerPosition;
  winningCardId: string;
  points: number;
}

export interface DiscardFlyState {
  active: boolean;
  playerDiscardLeft?: Card;
  playerDiscardRight?: Card;
  botSource?: 'left' | 'right';
  receivedCard?: Card;
}
