import { Card, Suit, Rank, PlayerPosition, Player, BarrelEvent } from '../types/game';
import { MARRIAGE_POINTS, SUIT_NAMES_RU } from './deck';

export const RANK_POWER: Record<Rank, number> = {
  'A': 6,
  '10': 5,
  'K': 4,
  'Q': 3,
  'J': 2,
  '9': 1,
};

const POSITIONS: PlayerPosition[] = ['bottom', 'left', 'right'];

export function getMarriageTitle(suit: Suit, isAces?: boolean): string {
  if (isAces) return 'Тузный Марьяж';
  return `${SUIT_NAMES_RU[suit].replace(/ы$|и$/, 'овый')} Марьяж`;
}

// Проверка возможности объявления марьяжа при ходе картой
// 1. Тузный марьяж (4 туза = 200 очков): объявляется при заходе с туза при наличии всех 4 тузов на руках.
// 2. Классический марьяж (Король + Дама): разрешен только со своего захода и ТОЛЬКО после взятия хотя бы 1 взятки.
export function checkMarriageOnPlay(
  hand: Card[],
  card: Card,
  isTrickLead: boolean,
  hasTakenTricks: boolean
): { canAnnounce: boolean; suit: Suit; points: number; isAcesMarriage?: boolean } | null {
  if (!isTrickLead) return null;

  // 1. Тузный марьяж (4 туза = 200 очков)
  if (card.rank === 'A') {
    const aceCount = hand.filter((c) => c.rank === 'A').length;
    if (aceCount === 4) {
      return {
        canAnnounce: true,
        suit: card.suit,
        points: 200,
        isAcesMarriage: true,
      };
    }
    return null;
  }

  // 2. Классический козырный марьяж (Король + Дама):
  // Запрещен до взятия хотя бы одной взятки в текущем раунде
  if (!hasTakenTricks) return null;
  if (card.rank !== 'K' && card.rank !== 'Q') return null;

  const partnerRank: Rank = card.rank === 'K' ? 'Q' : 'K';
  const hasPartner = hand.some((c) => c.suit === card.suit && c.rank === partnerRank);

  if (!hasPartner) return null;

  return {
    canAnnounce: true,
    suit: card.suit,
    points: MARRIAGE_POINTS[card.suit],
  };
}

// Определение доступных (легальных) карт для хода
export function getLegalCardsToPlay(
  hand: Card[],
  leadCard: Card | null,
  activeTrump: Suit | null
): Card[] {
  if (!leadCard) {
    return hand;
  }

  // 1. Обязан ходить в масть захода, если она есть
  const cardsInSuit = hand.filter((c) => c.suit === leadCard.suit);
  if (cardsInSuit.length > 0) {
    return cardsInSuit;
  }

  // 2. Если масти захода нет, обязан бить козырем (если козырь объявлен и есть в руке)
  if (activeTrump) {
    const trumps = hand.filter((c) => c.suit === activeTrump);
    if (trumps.length > 0) {
      return trumps;
    }
  }

  // 3. Если нет ни масти захода, ни козыря — сброс любой карты
  return hand;
}

export interface PlayedTrickCard {
  playerId: PlayerPosition;
  playerName: string;
  card: Card;
}

// Определение победителя взятки (из 3 карт)
export function determineTrickWinner(
  trick: PlayedTrickCard[],
  activeTrump: Suit | null
): PlayedTrickCard {
  if (trick.length === 0) {
    throw new Error('Trick is empty');
  }

  const leadSuit = trick[0].card.suit;

  if (activeTrump) {
    const trumps = trick.filter((t) => t.card.suit === activeTrump);
    if (trumps.length > 0) {
      return trumps.reduce((highest, current) =>
        RANK_POWER[current.card.rank] > RANK_POWER[highest.card.rank] ? current : highest
      );
    }
  }

  const leadSuitCards = trick.filter((t) => t.card.suit === leadSuit);
  return leadSuitCards.reduce((highest, current) =>
    RANK_POWER[current.card.rank] > RANK_POWER[highest.card.rank] ? current : highest
  );
}

// ==========================================
// Правило «Самосвала» (555 очков)
// ==========================================
export function applyDumpTruck(score: number): { score: number; triggered: boolean } {
  if (score === 555 || score === -555) {
    return { score: 0, triggered: true };
  }
  return { score, triggered: false };
}

function applyDumpTruckAll(
  newScores: Record<PlayerPosition, number>,
  dumpTrucks: Record<PlayerPosition, boolean>
) {
  POSITIONS.forEach((pos) => {
    const dt = applyDumpTruck(newScores[pos]);
    if (dt.triggered) {
      newScores[pos] = dt.score;
      dumpTrucks[pos] = true;
    }
  });
}

// Единая обработка выхода кандидатов (>= 880) и сталкивания с бочки
function resolveBarrelClimbers(params: {
  players: Record<PlayerPosition, Player>;
  contractor: PlayerPosition;
  initialBarrelPlayer: PlayerPosition | null;
  currentActiveBarrel: PlayerPosition | null;
  newScores: Record<PlayerPosition, number>;
  newBarrelCounts: Record<PlayerPosition, number>;
  dumpTrucks: Record<PlayerPosition, boolean>;
  barrelEvents: BarrelEvent[];
}) {
  const {
    players,
    contractor,
    initialBarrelPlayer,
    currentActiveBarrel,
    newScores,
    newBarrelCounts,
    dumpTrucks,
    barrelEvents,
  } = params;

  const candidates = POSITIONS.filter(
    (pos) => pos !== initialBarrelPlayer && newScores[pos] >= 880
  );

  if (candidates.length === 0) return;

  if (candidates.length === 1) {
    const climber = candidates[0];
    if (currentActiveBarrel) {
      const bumped = currentActiveBarrel;
      newScores[bumped] = 880 - 120;
      newBarrelCounts[bumped] = 0;
      barrelEvents.push({
        type: 'barrel_bump',
        player: climber,
        targetPlayer: bumped,
        text: `${players[climber].name} зашел на бочку и столкнул ${players[bumped].name}! Штраф -120 очков (${players[bumped].name}: 760).`,
      });
      const dt = applyDumpTruck(newScores[bumped]);
      if (dt.triggered) {
        newScores[bumped] = dt.score;
        dumpTrucks[bumped] = true;
      }
    }

    newScores[climber] = 880;
    newBarrelCounts[climber] = 1;
    barrelEvents.push({
      type: 'barrel_enter',
      player: climber,
      attempts: 1,
      text: `${players[climber].name} набрал 880 очков и сел на бочку! Счёт зафиксирован на 880 (попытка 1 из 3).`,
    });
    return;
  }

  // Несколько игроков одновременно претендуют на бочку: приоритет по большему счету, затем заказчик
  let primaryClimber = candidates[0];
  let secondaryClimber = candidates[1];
  if (
    newScores[candidates[1]] > newScores[candidates[0]] ||
    (newScores[candidates[1]] === newScores[candidates[0]] && candidates[1] === contractor)
  ) {
    primaryClimber = candidates[1];
    secondaryClimber = candidates[0];
  }

  if (currentActiveBarrel) {
    const bumped = currentActiveBarrel;
    newScores[bumped] = 880 - 120;
    newBarrelCounts[bumped] = 0;
    barrelEvents.push({
      type: 'barrel_bump',
      player: primaryClimber,
      targetPlayer: bumped,
      text: `${players[primaryClimber].name} столкнул ${players[bumped].name} с бочки (откат на 760)!`,
    });
  }

  newScores[primaryClimber] = 880;
  newBarrelCounts[primaryClimber] = 1;
  barrelEvents.push({
    type: 'barrel_enter',
    player: primaryClimber,
    attempts: 1,
    text: `${players[primaryClimber].name} сел на бочку! Счёт зафиксирован на 880.`,
  });

  newScores[secondaryClimber] = 760;
  newBarrelCounts[secondaryClimber] = 0;
  barrelEvents.push({
    type: 'barrel_fall',
    player: secondaryClimber,
    text: `${players[secondaryClimber].name} столкнут на подступах к бочке! Откат на 760 очков.`,
  });
}

// ==========================================
// Механика «Бочки» (880 очков) и подсчет очков кона
// ==========================================

export interface RoundScoringInput {
  players: Record<PlayerPosition, Player>;
  contractor: PlayerPosition;
  contractValue: number;
  earnedPoints: Record<PlayerPosition, number>;
  tricksTaken: Record<PlayerPosition, number>;
}

export interface RoundScoringResult {
  newScores: Record<PlayerPosition, number>;
  newBolts: Record<PlayerPosition, number>;
  newBarrelCounts: Record<PlayerPosition, number>;
  contractFulfilled: boolean;
  boltsGained: Record<PlayerPosition, boolean>;
  dumpTrucks: Record<PlayerPosition, boolean>;
  barrelEvents: BarrelEvent[];
  overallWinner: PlayerPosition | null;
}

export function calculateRoundScores(input: RoundScoringInput): RoundScoringResult {
  const { players, contractor, contractValue, earnedPoints, tricksTaken } = input;

  const initialBarrelPlayer = POSITIONS.find((p) => players[p].barrelCount > 0) || null;
  const contractorEarned = earnedPoints[contractor] || 0;
  const contractFulfilled = contractorEarned >= contractValue;

  const boltsGained: Record<PlayerPosition, boolean> = {
    bottom: (tricksTaken.bottom || 0) === 0,
    left: (tricksTaken.left || 0) === 0,
    right: (tricksTaken.right || 0) === 0,
  };

  const newScores: Record<PlayerPosition, number> = {
    bottom: players.bottom.score,
    left: players.left.score,
    right: players.right.score,
  };

  const newBolts: Record<PlayerPosition, number> = {
    bottom: players.bottom.bolts,
    left: players.left.bolts,
    right: players.right.bolts,
  };

  const newBarrelCounts: Record<PlayerPosition, number> = {
    bottom: players.bottom.barrelCount,
    left: players.left.barrelCount,
    right: players.right.barrelCount,
  };

  const dumpTrucks: Record<PlayerPosition, boolean> = {
    bottom: false,
    left: false,
    right: false,
  };

  const barrelEvents: BarrelEvent[] = [];
  let overallWinner: PlayerPosition | null = null;

  // 1. Очки за контракт или взятки
  if (initialBarrelPlayer === contractor) {
    // Победа с бочки возможна только при заказе >= 120 и достижении 1000+ очков
    if (contractFulfilled && contractValue >= 120 && players[contractor].score + contractValue >= 1000) {
      newScores[contractor] = players[contractor].score + contractValue;
      overallWinner = contractor;
      barrelEvents.push({
        type: 'barrel_win',
        player: contractor,
        text: `${players[contractor].name} выполнил заказ на бочке и побеждает в партии! 🏆`,
      });
    } else {
      newScores[contractor] = 880;
    }
  } else {
    if (contractFulfilled) {
      newScores[contractor] += contractValue;
    } else {
      newScores[contractor] -= contractValue;
    }
  }

  // Вистующие
  POSITIONS.forEach((pos) => {
    if (pos !== contractor) {
      if (initialBarrelPlayer === pos) {
        newScores[pos] = 880;
      } else {
        const rounded = Math.round((earnedPoints[pos] || 0) / 5) * 5;
        newScores[pos] += rounded;
      }
    }
  });

  // 2. Обработка болтов (0 взяток)
  POSITIONS.forEach((pos) => {
    if (boltsGained[pos]) {
      newBolts[pos] += 1;
      if (newBolts[pos] >= 3) {
        newScores[pos] -= 120;
        newBolts[pos] = 0;
      }
    }
  });

  // 3. Самосвал после базового начисления очков и болтов
  applyDumpTruckAll(newScores, dumpTrucks);

  if (overallWinner) {
    return {
      newScores,
      newBolts,
      newBarrelCounts,
      contractFulfilled,
      boltsGained,
      dumpTrucks,
      barrelEvents,
      overallWinner,
    };
  }

  // 4. Логика Бочки: обновление попыток текущего сидящего на бочке
  let currentActiveBarrel: PlayerPosition | null = null;

  if (initialBarrelPlayer) {
    const nextAttempt = players[initialBarrelPlayer].barrelCount + 1;
    if (nextAttempt > 3) {
      newScores[initialBarrelPlayer] = 880 - 120;
      newBarrelCounts[initialBarrelPlayer] = 0;
      barrelEvents.push({
        type: 'barrel_fall',
        player: initialBarrelPlayer,
        attempts: 3,
        text: `${players[initialBarrelPlayer].name} не сыграл заказ за 3 раунда и слетел с бочки! Штраф -120 очков (откат на 760).`,
      });
      applyDumpTruckAll(newScores, dumpTrucks);
      currentActiveBarrel = null;
    } else {
      newBarrelCounts[initialBarrelPlayer] = nextAttempt;
      newScores[initialBarrelPlayer] = 880;
      barrelEvents.push({
        type: 'barrel_attempt',
        player: initialBarrelPlayer,
        attempts: nextAttempt,
        text: `${players[initialBarrelPlayer].name} на бочке: заказ не сыгран (попытка ${nextAttempt} из 3).`,
      });
      currentActiveBarrel = initialBarrelPlayer;
    }
  }

  // 5. Проверка кандидатов на посадку на бочку (>= 880)
  resolveBarrelClimbers({
    players,
    contractor,
    initialBarrelPlayer,
    currentActiveBarrel,
    newScores,
    newBarrelCounts,
    dumpTrucks,
    barrelEvents,
  });

  // 6. Финальный проход Самосвала
  applyDumpTruckAll(newScores, dumpTrucks);

  return {
    newScores,
    newBolts,
    newBarrelCounts,
    contractFulfilled,
    boltsGained,
    dumpTrucks,
    barrelEvents,
    overallWinner,
  };
}

// ==========================================
// Подсчет при росписи игры («Расписать игру»)
// ==========================================
export interface ConcedeScoringInput {
  players: Record<PlayerPosition, Player>;
  contractor: PlayerPosition;
  contractValue: number;
}

export interface ConcedeScoringResult {
  newScores: Record<PlayerPosition, number>;
  newBarrelCounts: Record<PlayerPosition, number>;
  dumpTrucks: Record<PlayerPosition, boolean>;
  barrelEvents: BarrelEvent[];
}

export function calculateConcedeScores(input: ConcedeScoringInput): ConcedeScoringResult {
  const { players, contractor, contractValue } = input;
  const initialBarrelPlayer = POSITIONS.find((p) => players[p].barrelCount > 0) || null;

  const newScores: Record<PlayerPosition, number> = {
    bottom: players.bottom.score,
    left: players.left.score,
    right: players.right.score,
  };

  const newBarrelCounts: Record<PlayerPosition, number> = {
    bottom: players.bottom.barrelCount,
    left: players.left.barrelCount,
    right: players.right.barrelCount,
  };

  const dumpTrucks: Record<PlayerPosition, boolean> = {
    bottom: false,
    left: false,
    right: false,
  };

  const barrelEvents: BarrelEvent[] = [];

  if (initialBarrelPlayer === contractor) {
    const nextAttempt = players[contractor].barrelCount + 1;
    if (nextAttempt > 3) {
      newScores[contractor] = 760;
      newBarrelCounts[contractor] = 0;
      barrelEvents.push({
        type: 'barrel_fall',
        player: contractor,
        attempts: 3,
        text: `${players[contractor].name} расписал игру на бочке и слетел со штрафом -120 очков (счёт: 760)!`,
      });
    } else {
      newBarrelCounts[contractor] = nextAttempt;
      newScores[contractor] = 880;
      barrelEvents.push({
        type: 'barrel_attempt',
        player: contractor,
        attempts: nextAttempt,
        text: `${players[contractor].name} расписал игру на бочке (попытка ${nextAttempt} из 3).`,
      });
    }
  } else {
    newScores[contractor] -= contractValue;
  }

  POSITIONS.forEach((pos) => {
    if (pos !== contractor) {
      if (initialBarrelPlayer === pos) {
        newScores[pos] = 880;
      } else {
        newScores[pos] += 60;
      }
    }
  });

  applyDumpTruckAll(newScores, dumpTrucks);

  const currentActiveBarrel = POSITIONS.find((p) => newBarrelCounts[p] > 0) || null;
  resolveBarrelClimbers({
    players,
    contractor,
    initialBarrelPlayer,
    currentActiveBarrel,
    newScores,
    newBarrelCounts,
    dumpTrucks,
    barrelEvents,
  });

  applyDumpTruckAll(newScores, dumpTrucks);

  return {
    newScores,
    newBarrelCounts,
    dumpTrucks,
    barrelEvents,
  };
}
