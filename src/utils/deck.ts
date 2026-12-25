import { Card, Suit, Rank } from '../types/game';

export const SUITS: { symbol: Suit; code: string; name: string; isRed: boolean; marriagePoints: number }[] = [
  { symbol: '♠', code: 'spades', name: 'Пики', isRed: false, marriagePoints: 40 },
  { symbol: '♣', code: 'clubs', name: 'Трефы', isRed: false, marriagePoints: 60 },
  { symbol: '♦', code: 'diamonds', name: 'Бубны', isRed: true, marriagePoints: 80 },
  { symbol: '♥', code: 'hearts', name: 'Червы', isRed: true, marriagePoints: 100 },
];

export const MARRIAGE_POINTS: Record<Suit, number> = {
  '♠': 40,
  '♣': 60,
  '♦': 80,
  '♥': 100,
};

export const SUIT_NAMES_RU: Record<Suit, string> = {
  '♠': 'Пики',
  '♣': 'Трефы',
  '♦': 'Бубны',
  '♥': 'Червы',
};

export const RANKS: { rank: Rank; name: string; points: number }[] = [
  { rank: '9', name: 'Девятка', points: 0 },
  { rank: '10', name: 'Десятка', points: 10 },
  { rank: 'J', name: 'Валет', points: 2 },
  { rank: 'Q', name: 'Дама', points: 3 },
  { rank: 'K', name: 'Король', points: 4 },
  { rank: 'A', name: 'Туз', points: 11 },
];

export function createThousandDeck(): Card[] {
  const deck: Card[] = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({
        id: `${s.code}_${r.rank}`,
        suit: s.symbol,
        rank: r.rank,
        points: r.points,
        suitName: s.name,
        rankName: r.name,
        isRed: s.isRed,
        image: `/cards/${r.rank}_${s.code}.webp`,
      });
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function dealCards(shuffled: Card[]): {
  playerHand: Card[];
  leftHand: Card[];
  rightHand: Card[];
  talon: Card[];
} {
  return {
    playerHand: shuffled.slice(0, 7),
    leftHand: shuffled.slice(7, 14),
    rightHand: shuffled.slice(14, 21),
    talon: shuffled.slice(21, 24),
  };
}

export function sortCards(cards: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = { '♠': 1, '♣': 2, '♦': 3, '♥': 4 };
  return [...cards].sort((a, b) => {
    if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
    return b.points - a.points;
  });
}
