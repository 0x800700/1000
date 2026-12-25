import { describe, expect, it } from 'vitest';
import { Card, Rank, Suit } from '../../types/game';
import { assignBotDiscards, calculateMaxBotBid, chooseBotCardToPlay, pickCardsToDiscard } from '../ai';
import { createInitialPlayers } from '../../state/gameReducer';

function card(suit: Suit, rank: Rank): Card {
  const ptsMap: Record<Rank, number> = { '9': 0, J: 2, Q: 3, K: 4, '10': 10, A: 11 };
  const codeMap: Record<Suit, string> = { '♠': 'spades', '♣': 'clubs', '♦': 'diamonds', '♥': 'hearts' };
  return {
    id: `${codeMap[suit]}_${rank}`,
    suit,
    rank,
    points: ptsMap[rank],
    suitName: suit,
    rankName: rank,
    isRed: suit === '♥' || suit === '♦',
    image: '',
  };
}

describe('calculateMaxBotBid', () => {
  it('bids high with 4 aces and enforces >= 120 on barrel', () => {
    const acesHand = [
      card('♠', 'A'),
      card('♣', 'A'),
      card('♦', 'A'),
      card('♥', 'A'),
      card('♠', '10'),
      card('♥', 'K'),
      card('♥', 'Q'),
    ];
    expect(calculateMaxBotBid(acesHand, 'left')).toBeGreaterThanOrEqual(240);
    expect(calculateMaxBotBid(acesHand, 'right')).toBeGreaterThanOrEqual(220);

    const weakHand = [
      card('♣', '9'),
      card('♠', '9'),
      card('♥', '9'),
      card('♦', '9'),
      card('♣', 'J'),
      card('♠', 'J'),
      card('♥', 'J'),
    ];
    expect(calculateMaxBotBid(weakHand, 'left', false)).toBeLessThanOrEqual(105);
    expect(calculateMaxBotBid(weakHand, 'left', true)).toBeGreaterThanOrEqual(125);
    expect(calculateMaxBotBid(weakHand, 'right', true)).toBeGreaterThanOrEqual(120);
  });
});

describe('pickCardsToDiscard', () => {
  it('protects all marriages in hand automatically when discarding', () => {
    const hand = [
      card('♥', 'K'),
      card('♥', 'Q'),
      card('♦', 'K'),
      card('♦', 'Q'),
      card('♠', 'A'),
      card('♣', '10'),
      card('♠', '9'),
      card('♣', 'J'),
      card('♦', '9'),
      card('♥', 'J'),
    ];
    const [d1, d2] = pickCardsToDiscard(hand);
    expect(['9', 'J']).toContain(d1.rank);
    expect(['9', 'J']).toContain(d2.rank);
  });

  it('never breaks a second marriage even when low cards are scarce', () => {
    const hand = [
      card('♥', 'K'),
      card('♥', 'Q'),
      card('♦', 'K'),
      card('♦', 'Q'),
      card('♠', 'A'),
      card('♣', 'A'),
      card('♠', '10'),
      card('♣', '10'),
      card('♠', 'K'),
      card('♣', '9'),
    ];
    const [d1, d2] = pickCardsToDiscard(hand);
    const ids = [d1.id, d2.id];
    expect(ids).toContain('clubs_9');
    expect(ids).toContain('spades_K');
  });
});

describe('chooseBotCardToPlay', () => {
  it('announces 4-aces marriage on lead', () => {
    const hand = [
      card('♠', 'A'),
      card('♣', 'A'),
      card('♦', 'A'),
      card('♥', 'A'),
      card('♥', 'K'),
      card('♥', 'Q'),
    ];
    const play = chooseBotCardToPlay('left', hand, [], null, false);
    expect(play.isMarriageAnnouncement).toBe(true);
    expect(play.marriageInfo?.points).toBe(200);
  });

  it('prefers leading Queen over King when announcing K+Q marriage', () => {
    const hand = [card('♥', 'K'), card('♥', 'Q'), card('♠', '9')];
    const play = chooseBotCardToPlay('right', hand, [], null, true);
    expect(play.isMarriageAnnouncement).toBe(true);
    expect(play.card.rank).toBe('Q');
  });

  it('does not waste Ace or Ten in 2nd seat on a 0-point 9 lead', () => {
    const hand = [card('♠', 'A'), card('♠', '10'), card('♠', '9')];
    const play = chooseBotCardToPlay(
      'left',
      hand,
      [{ playerId: 'bottom', playerName: 'Вы', card: card('♠', '9'), rotation: 0, offsetX: 0, offsetY: 0 }],
      null,
      false
    );
    expect(play.card.rank).toBe('9');
  });
});

describe('assignBotDiscards', () => {
  it('gives the lower-point card to the higher-scoring non-barrel opponent', () => {
    const players = createInitialPlayers();
    players.bottom.score = 720;
    players.right.score = 400;

    const low = card('♠', '9');
    const high = card('♣', 'J');

    const res = assignBotDiscards(low, high, 'left', players);
    expect(res.cardForPlayer.id).toBe(low.id);
    expect(res.cardForOtherBot.id).toBe(high.id);
  });

  it('splits randomly when opponents are close in score', () => {
    const players = createInitialPlayers();
    players.bottom.score = 300;
    players.right.score = 320;

    const low = card('♠', '9');
    const high = card('♣', 'J');

    const first = assignBotDiscards(low, high, 'left', players, () => 0.2);
    const second = assignBotDiscards(low, high, 'left', players, () => 0.8);
    expect(first.cardForPlayer.id).toBe(low.id);
    expect(second.cardForPlayer.id).toBe(high.id);
  });
});
