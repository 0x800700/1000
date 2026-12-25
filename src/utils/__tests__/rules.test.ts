import { describe, expect, it } from 'vitest';
import { Card, Player, PlayerPosition, Rank, Suit } from '../../types/game';
import {
  applyDumpTruck,
  calculateConcedeScores,
  calculateRoundScores,
  checkMarriageOnPlay,
  determineTrickWinner,
  getLegalCardsToPlay,
} from '../rules';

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

function createPlayers(bottomScore = 0, leftScore = 0, rightScore = 0): Record<PlayerPosition, Player> {
  return {
    bottom: { id: 'p1', name: 'Вы', position: 'bottom', score: bottomScore, bolts: 0, barrelCount: 0, penalties: 0, hand: [], avatar: '' },
    left: { id: 'p2', name: 'Васька', position: 'left', score: leftScore, bolts: 0, barrelCount: 0, penalties: 0, hand: [], avatar: '' },
    right: { id: 'p3', name: 'Духовитый', position: 'right', score: rightScore, bolts: 0, barrelCount: 0, penalties: 0, hand: [], avatar: '' },
  };
}

describe('checkMarriageOnPlay', () => {
  const fourAcesHand: Card[] = [
    card('♠', 'A'),
    card('♣', 'A'),
    card('♦', 'A'),
    card('♥', 'A'),
    card('♠', '10'),
    card('♥', 'K'),
    card('♥', 'Q'),
  ];

  it('announces 4-aces marriage (200 pts) on lead even before taking a trick', () => {
    const res = checkMarriageOnPlay(fourAcesHand, card('♠', 'A'), true, false);
    expect(res).toEqual({
      canAnnounce: true,
      suit: '♠',
      points: 200,
      isAcesMarriage: true,
    });
  });

  it('does not announce 4-aces marriage with only 3 aces or when not leading', () => {
    expect(checkMarriageOnPlay(fourAcesHand.slice(1), card('♣', 'A'), true, true)).toBeNull();
    expect(checkMarriageOnPlay(fourAcesHand, card('♠', 'A'), false, true)).toBeNull();
  });

  it('blocks K+Q marriage before taking the first trick', () => {
    expect(checkMarriageOnPlay(fourAcesHand, card('♥', 'K'), true, false)).toBeNull();
  });

  it('announces K+Q marriage after taking at least one trick', () => {
    const res = checkMarriageOnPlay(fourAcesHand, card('♥', 'K'), true, true);
    expect(res).toEqual({ canAnnounce: true, suit: '♥', points: 100 });
  });
});

describe('getLegalCardsToPlay & determineTrickWinner', () => {
  it('enforces following suit first, then trumping, then any card', () => {
    const hand = [card('♠', '9'), card('♥', 'A'), card('♣', '10')];
    expect(getLegalCardsToPlay(hand, card('♠', 'A'), '♥')).toEqual([card('♠', '9')]);
    expect(getLegalCardsToPlay(hand, card('♦', '9'), '♥')).toEqual([card('♥', 'A')]);
    expect(getLegalCardsToPlay(hand, card('♦', '9'), null)).toEqual(hand);
  });

  it('determines trick winner considering active trump and rank power', () => {
    const winnerNoTrump = determineTrickWinner(
      [
        { playerId: 'bottom', playerName: 'Вы', card: card('♠', 'K') },
        { playerId: 'left', playerName: 'Васька', card: card('♠', '10') },
        { playerId: 'right', playerName: 'Духовитый', card: card('♥', 'A') },
      ],
      null
    );
    expect(winnerNoTrump.playerId).toBe('left');

    const winnerWithTrump = determineTrickWinner(
      [
        { playerId: 'bottom', playerName: 'Вы', card: card('♠', 'A') },
        { playerId: 'left', playerName: 'Васька', card: card('♥', '9') },
        { playerId: 'right', playerName: 'Духовитый', card: card('♠', '10') },
      ],
      '♥'
    );
    expect(winnerWithTrump.playerId).toBe('left');
  });
});

describe('applyDumpTruck', () => {
  it('resets exact 555 and -555 to 0', () => {
    expect(applyDumpTruck(555)).toEqual({ score: 0, triggered: true });
    expect(applyDumpTruck(-555)).toEqual({ score: 0, triggered: true });
    expect(applyDumpTruck(550)).toEqual({ score: 550, triggered: false });
  });
});

describe('calculateRoundScores', () => {
  it('triggers dump truck when reaching 555 in a round', () => {
    const players = createPlayers(455, 200, 150);
    const res = calculateRoundScores({
      players,
      contractor: 'bottom',
      contractValue: 100,
      earnedPoints: { bottom: 100, left: 10, right: 10 },
      tricksTaken: { bottom: 6, left: 1, right: 1 },
    });
    expect(res.newScores.bottom).toBe(0);
    expect(res.dumpTrucks.bottom).toBe(true);
  });

  it('applies -120 penalty on 3rd bolt', () => {
    const players = createPlayers(300, 200, 150);
    players.right.bolts = 2;
    const res = calculateRoundScores({
      players,
      contractor: 'bottom',
      contractValue: 100,
      earnedPoints: { bottom: 100, left: 20, right: 0 },
      tricksTaken: { bottom: 6, left: 2, right: 0 },
    });
    expect(res.boltsGained.right).toBe(true);
    expect(res.newBolts.right).toBe(0);
    expect(res.newScores.right).toBe(30);
  });

  it('puts player on barrel at 880, tracks 3 attempts, and falls to 760 after 3rd failed round', () => {
    const p1 = createPlayers(800, 200, 150);
    const enter = calculateRoundScores({
      players: p1,
      contractor: 'bottom',
      contractValue: 100,
      earnedPoints: { bottom: 100, left: 10, right: 10 },
      tricksTaken: { bottom: 6, left: 1, right: 1 },
    });
    expect(enter.newScores.bottom).toBe(880);
    expect(enter.newBarrelCounts.bottom).toBe(1);

    const p2 = createPlayers(880, 400, 200);
    p2.bottom.barrelCount = 3;
    const fall = calculateRoundScores({
      players: p2,
      contractor: 'left',
      contractValue: 100,
      earnedPoints: { bottom: 40, left: 100, right: 10 },
      tricksTaken: { bottom: 2, left: 5, right: 1 },
    });
    expect(fall.newScores.bottom).toBe(760);
    expect(fall.newBarrelCounts.bottom).toBe(0);
    expect(fall.barrelEvents.some((e) => e.type === 'barrel_fall')).toBe(true);
  });

  it('bumps existing barrel holder when another player reaches 880', () => {
    const players = createPlayers(880, 800, 200);
    players.bottom.barrelCount = 1;
    const res = calculateRoundScores({
      players,
      contractor: 'left',
      contractValue: 100,
      earnedPoints: { bottom: 10, left: 110, right: 10 },
      tricksTaken: { bottom: 1, left: 6, right: 1 },
    });
    expect(res.newScores.left).toBe(880);
    expect(res.newBarrelCounts.left).toBe(1);
    expect(res.newScores.bottom).toBe(760);
    expect(res.newBarrelCounts.bottom).toBe(0);
  });

  it('requires contractValue >= 120 to win from the barrel (reaching 1000+)', () => {
    const playersWin = createPlayers(880, 500, 300);
    playersWin.bottom.barrelCount = 1;
    const winRes = calculateRoundScores({
      players: playersWin,
      contractor: 'bottom',
      contractValue: 120,
      earnedPoints: { bottom: 120, left: 5, right: 5 },
      tricksTaken: { bottom: 7, left: 1, right: 0 },
    });
    expect(winRes.newScores.bottom).toBe(1000);
    expect(winRes.overallWinner).toBe('bottom');

    const playersNoWin = createPlayers(880, 500, 300);
    playersNoWin.bottom.barrelCount = 1;
    const noWinRes = calculateRoundScores({
      players: playersNoWin,
      contractor: 'bottom',
      contractValue: 100,
      earnedPoints: { bottom: 125, left: 0, right: 0 },
      tricksTaken: { bottom: 8, left: 0, right: 0 },
    });
    expect(noWinRes.overallWinner).toBeNull();
    expect(noWinRes.newScores.bottom).toBe(880);
  });
});

describe('calculateConcedeScores', () => {
  it('triggers dump truck and resolves two simultaneous barrel climbers by score', () => {
    const players = createPlayers(500, 860, 830);
    const res = calculateConcedeScores({
      players,
      contractor: 'bottom',
      contractValue: 100,
    });
    // Васька: 860+60=920 > Духовитый: 830+60=890 => Васька садится на бочку, Духовитый откат 760
    expect(res.newScores.left).toBe(880);
    expect(res.newBarrelCounts.left).toBe(1);
    expect(res.newScores.right).toBe(760);
    expect(res.newBarrelCounts.right).toBe(0);
  });
});
