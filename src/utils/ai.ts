import { Card, Player, Suit, TrickCard, SpeechEntry } from '../types/game';
import { MARRIAGE_POINTS } from './deck';
import { getLegalCardsToPlay, checkMarriageOnPlay, determineTrickWinner, PlayedTrickCard, RANK_POWER } from './rules';

// Оценка марьяжей в руке
export function getMarriagesInHand(hand: Card[]): { suit: Suit; points: number }[] {
  const suits: Suit[] = ['♠', '♣', '♦', '♥'];
  const marriages: { suit: Suit; points: number }[] = [];

  for (const s of suits) {
    const hasKing = hand.some((c) => c.suit === s && c.rank === 'K');
    const hasQueen = hand.some((c) => c.suit === s && c.rank === 'Q');
    if (hasKing && hasQueen) {
      marriages.push({ suit: s, points: MARRIAGE_POINTS[s] });
    }
  }

  return marriages;
}

// Оценка максимальной разумной ставки для бота с учетом характера
export function calculateMaxBotBid(
  hand: Card[],
  botPos: 'left' | 'right',
  isOnBarrel: boolean = false
): number {
  const marriages = getMarriagesInHand(hand);
  const acesCount = hand.filter((c) => c.rank === 'A').length;
  const tensCount = hand.filter((c) => c.rank === '10').length;
  const acesMarriagePoints = acesCount === 4 ? 200 : 0;
  const totalMarriagePoints = marriages.reduce((sum, m) => sum + m.points, 0) + acesMarriagePoints;

  const strongCardPoints = hand.reduce((sum, c) => {
    if (c.rank === 'A') return sum + 11;
    if (c.rank === '10') return sum + 10;
    if (c.rank === 'K') return sum + 4;
    return sum;
  }, 0);

  if (botPos === 'left') {
    let maxBid = 100;
    if (totalMarriagePoints > 0) {
      let trickExpectation = 55 + Math.floor(strongCardPoints * 0.6);
      if (acesCount >= 2) trickExpectation += 15;
      if (tensCount >= 2) trickExpectation += 10;
      const estimate = totalMarriagePoints + trickExpectation + 10;
      maxBid = Math.floor(estimate / 5) * 5;
    } else if (acesCount >= 3) {
      maxBid = 130;
    } else if (acesCount === 2) {
      maxBid = 120;
    } else if (acesCount === 1 && strongCardPoints >= 21) {
      maxBid = 110;
    } else if (acesCount === 1 || strongCardPoints >= 18) {
      maxBid = 105;
    }
    if (isOnBarrel) {
      maxBid = Math.max(125, maxBid);
    }
    return Math.max(100, Math.min(300, maxBid));
  }

  let maxBid = 100;
  if (totalMarriagePoints > 0) {
    let trickExpectation = 45 + Math.floor(strongCardPoints * 0.55);
    if (acesCount >= 2) trickExpectation += 10;
    if (tensCount >= 2) trickExpectation += 5;
    const estimate = totalMarriagePoints + trickExpectation;
    maxBid = Math.floor(estimate / 5) * 5;
  } else if (acesCount >= 3) {
    maxBid = 125;
  } else if (acesCount === 2 && strongCardPoints >= 25) {
    maxBid = 115;
  } else if (acesCount === 2) {
    maxBid = 110;
  } else if (acesCount === 1 && strongCardPoints >= 21) {
    maxBid = 105;
  }
  if (isOnBarrel) {
    maxBid = Math.max(120, maxBid);
  }
  return Math.max(100, Math.min(280, maxBid));
}

function getMarriageSuitsSet(hand: Card[], explicitSuits?: Suit | Suit[]): Set<Suit> {
  if (explicitSuits) {
    return new Set(Array.isArray(explicitSuits) ? explicitSuits : [explicitSuits]);
  }
  return new Set(getMarriagesInHand(hand).map((m) => m.suit));
}

// Выбор 2 наименее ценных карт для сноса (с сохранением всех марьяжей и 4 тузов)
export function pickCardsToDiscard(hand: Card[], keepMarriageSuits?: Suit | Suit[]): [Card, Card] {
  const acesCount = hand.filter((c) => c.rank === 'A').length;
  const hasAcesMarriage = acesCount === 4;
  const protectedSuits = getMarriageSuitsSet(hand, keepMarriageSuits);

  const sorted = [...hand].sort((a, b) => {
    if (hasAcesMarriage) {
      if (a.rank === 'A' && b.rank !== 'A') return 1;
      if (a.rank !== 'A' && b.rank === 'A') return -1;
    }

    const aIsMarriage = protectedSuits.has(a.suit) && (a.rank === 'K' || a.rank === 'Q');
    const bIsMarriage = protectedSuits.has(b.suit) && (b.rank === 'K' || b.rank === 'Q');
    if (aIsMarriage && !bIsMarriage) return 1;
    if (!aIsMarriage && bIsMarriage) return -1;

    const aIsHigh = a.rank === 'A' || a.rank === '10';
    const bIsHigh = b.rank === 'A' || b.rank === '10';
    if (aIsHigh && !bIsHigh) return 1;
    if (!aIsHigh && bIsHigh) return -1;

    if (a.rank === '9' && b.rank !== '9') return -1;
    if (a.rank !== '9' && b.rank === '9') return 1;

    if (a.rank === 'J' && b.rank !== 'J') return -1;
    if (a.rank !== 'J' && b.rank === 'J') return 1;

    return a.points - b.points;
  });

  return [sorted[0], sorted[1]];
}

// Тактическое распределение 2 сносимых карт между двумя соперниками:
// если один из соперников заметно ближе к победе (и не сидит на бочке), ему уходит более дешевая карта;
// при близком счете распределение случайно, чтобы не было систематического перекоса.
export function assignBotDiscards(
  discard1: Card,
  discard2: Card,
  botPos: 'left' | 'right',
  players: Record<'bottom' | 'left' | 'right', Player>,
  rng: () => number = Math.random
): { cardForPlayer: Card; cardForOtherBot: Card } {
  const otherBot: 'left' | 'right' = botPos === 'left' ? 'right' : 'left';
  const lowCard = discard1.points <= discard2.points ? discard1 : discard2;
  const highCard = lowCard === discard1 ? discard2 : discard1;

  const playerScore = players.bottom.barrelCount > 0 ? -1 : players.bottom.score;
  const otherBotScore = players[otherBot].barrelCount > 0 ? -1 : players[otherBot].score;

  if (playerScore - otherBotScore > 100) {
    return { cardForPlayer: lowCard, cardForOtherBot: highCard };
  }
  if (otherBotScore - playerScore > 100) {
    return { cardForPlayer: highCard, cardForOtherBot: lowCard };
  }

  return rng() < 0.5
    ? { cardForPlayer: lowCard, cardForOtherBot: highCard }
    : { cardForPlayer: highCard, cardForOtherBot: lowCard };
}

// Выбор оптимальной карты при проигрыше взятки или безопасном заходе (бережет невыложенные марьяжи и 10-ки)
function pickSafeLowCard(candidates: Card[], fullHand: Card[]): Card {
  const marriageSuits = new Set(getMarriagesInHand(fullHand).map((m) => m.suit));
  const acesMarriage = fullHand.filter((c) => c.rank === 'A').length === 4;

  const sorted = [...candidates].sort((a, b) => {
    const aProtected =
      (acesMarriage && a.rank === 'A') ||
      (marriageSuits.has(a.suit) && (a.rank === 'K' || a.rank === 'Q'));
    const bProtected =
      (acesMarriage && b.rank === 'A') ||
      (marriageSuits.has(b.suit) && (b.rank === 'K' || b.rank === 'Q'));
    if (aProtected && !bProtected) return 1;
    if (!aProtected && bProtected) return -1;
    return a.points - b.points;
  });

  return sorted[0];
}

// Умный выбор хода бота
export function chooseBotCardToPlay(
  botPos: 'left' | 'right',
  botHand: Card[],
  trickCards: TrickCard[],
  activeTrump: Suit | null,
  hasTakenTricks: boolean = false,
  isContractor: boolean = false
): { card: Card; isMarriageAnnouncement: boolean; marriageInfo: ReturnType<typeof checkMarriageOnPlay> } {
  const leadCard = trickCards[0]?.card || null;
  const legalCards = getLegalCardsToPlay(botHand, leadCard, activeTrump);

  // 1. Заход первым во взятку
  if (trickCards.length === 0) {
    const marriages = legalCards
      .map((c) => ({ card: c, info: checkMarriageOnPlay(botHand, c, true, hasTakenTricks) }))
      .filter((m): m is { card: Card; info: NonNullable<ReturnType<typeof checkMarriageOnPlay>> } => m.info !== null);

    if (marriages.length > 0) {
      marriages.sort((a, b) => {
        if (b.info.points !== a.info.points) return b.info.points - a.info.points;
        // При K+Q марьяже выгоднее заходить с Дамы (3 очка), сохраняя старшего Короля
        if (a.card.rank === 'Q' && b.card.rank === 'K') return -1;
        if (a.card.rank === 'K' && b.card.rank === 'Q') return 1;
        return 0;
      });
      const chosen = marriages[0];
      return {
        card: chosen.card,
        isMarriageAnnouncement: true,
        marriageInfo: chosen.info,
      };
    }

    // Если бот — заказчик и козырь уже объявлен, выбиваем козыри тузом
    if (isContractor && activeTrump) {
      const trumpAce = legalCards.find((c) => c.suit === activeTrump && c.rank === 'A');
      if (trumpAce) {
        return { card: trumpAce, isMarriageAnnouncement: false, marriageInfo: null };
      }
    }

    if (botPos === 'left') {
      if (activeTrump) {
        const trumpAceOrTen = legalCards.find(
          (c) => c.suit === activeTrump && (c.rank === 'A' || c.rank === '10')
        );
        if (trumpAceOrTen) {
          return { card: trumpAceOrTen, isMarriageAnnouncement: false, marriageInfo: null };
        }
      }
      const sideAce = legalCards.find((c) => c.rank === 'A');
      if (sideAce) return { card: sideAce, isMarriageAnnouncement: false, marriageInfo: null };
      return { card: pickSafeLowCard(legalCards, botHand), isMarriageAnnouncement: false, marriageInfo: null };
    }

    const nonTrumpAce = legalCards.find((c) => c.rank === 'A' && c.suit !== activeTrump);
    if (nonTrumpAce) return { card: nonTrumpAce, isMarriageAnnouncement: false, marriageInfo: null };

    return { card: pickSafeLowCard(legalCards, botHand), isMarriageAnnouncement: false, marriageInfo: null };
  }

  // 2. Второй или третий ход во взятке
  const playedSoFar: PlayedTrickCard[] = trickCards.map((t) => ({
    playerId: t.playerId,
    playerName: t.playerName,
    card: t.card,
  }));

  const trickValue = trickCards.reduce((sum, t) => sum + t.card.points, 0);

  const winningOptions = legalCards.filter((candidate) => {
    const testTrick: PlayedTrickCard[] = [
      ...playedSoFar,
      { playerId: botPos, playerName: botPos, card: candidate },
    ];
    const testWinner = determineTrickWinner(testTrick, activeTrump);
    return testWinner.playerId === botPos;
  });

  if (winningOptions.length > 0) {
    const marriageSuits = new Set(getMarriagesInHand(botHand).map((m) => m.suit));
    const sortedWinners = [...winningOptions].sort((a, b) => {
      const aIsTrump = a.suit === activeTrump;
      const bIsTrump = b.suit === activeTrump;
      if (aIsTrump && !bIsTrump) return 1;
      if (!aIsTrump && bIsTrump) return -1;

      // Стараемся не разрушать собственный марьяж при взятии взятки, если есть альтернатива
      const aIsMarriage = marriageSuits.has(a.suit) && (a.rank === 'K' || a.rank === 'Q');
      const bIsMarriage = marriageSuits.has(b.suit) && (b.rank === 'K' || b.rank === 'Q');
      if (aIsMarriage && !bIsMarriage) return 1;
      if (!aIsMarriage && bIsMarriage) return -1;

      return RANK_POWER[a.rank] - RANK_POWER[b.rank];
    });

    if (trickValue >= 10 || trickCards.length === 2) {
      return { card: sortedWinners[0], isMarriageAnnouncement: false, marriageInfo: null };
    }

    // Во 2-й руке на мелкую взятку (<= 4 очков) не тратим Туза или Десятку, если можно пропустить мелочью
    const bestCandidate = sortedWinners[0];
    if (trickValue <= 4 && (bestCandidate.rank === 'A' || bestCandidate.rank === '10')) {
      const nonWinners = legalCards.filter((c) => c.rank === '9' || c.rank === 'J');
      if (nonWinners.length > 0) {
        return { card: pickSafeLowCard(nonWinners, botHand), isMarriageAnnouncement: false, marriageInfo: null };
      }
    }

    return { card: bestCandidate, isMarriageAnnouncement: false, marriageInfo: null };
  }

  return { card: pickSafeLowCard(legalCards, botHand), isMarriageAnnouncement: false, marriageInfo: null };
}

export type BotReactionEvent =
  | 'win_big'
  | 'win_normal'
  | 'loss_heavy'
  | 'marriage'
  | 'pass'
  | 'barrel_enter'
  | 'barrel_bump'
  | 'barrel_fall'
  | 'dump_truck';

const EVENT_TONE: Record<BotReactionEvent, SpeechEntry['tone']> = {
  win_big: 'win',
  win_normal: 'win',
  loss_heavy: 'loss',
  marriage: 'barrel',
  pass: 'pass',
  barrel_enter: 'barrel',
  barrel_bump: 'barrel',
  barrel_fall: 'loss',
  dump_truck: 'loss',
};

export function getBotReaction(botPos: 'left' | 'right', event: BotReactionEvent): SpeechEntry {
  return {
    text: getBotReactionPhrase(botPos, event),
    tone: EVENT_TONE[event],
  };
}

// Характерные реплики и реакции ботов
export function getBotReactionPhrase(botPos: 'left' | 'right', event: BotReactionEvent): string {
  if (botPos === 'left') {
    switch (event) {
      case 'win_big':
        return pickRandom([
          'Моё! Хорошо пошла!',
          'С полем! Вот это улов!',
          'Забираю с походом!',
          'Красиво зашла!',
        ]);
      case 'win_normal':
        return pickRandom(['Беру взятку.', 'В копилку!', 'Не зевай!']);
      case 'loss_heavy':
        return pickRandom([
          'Эх, мою десятку срубили!',
          'Ну ты жук!',
          'Жалко туза...',
          'Отыграюсь еще!',
        ]);
      case 'marriage':
        return pickRandom([
          'Хвалю! Держись!',
          'Ого, козыри пошли!',
          'Держи карман шире!',
        ]);
      case 'pass':
        return pickRandom([
          'Карта не идет, пас.',
          'Играйте без меня!',
          'Пасую, не мой кон.',
        ]);
      case 'barrel_enter':
        return pickRandom([
          'Я на бочке! Держитесь!',
          'Сел на бочку, готовьте победу!',
          'Осталось 120 очков до тысячи!',
        ]);
      case 'barrel_bump':
        return pickRandom([
          'А ну слезай с бочки, подвинься!',
          'Столкнул тебя, теперь бочка моя!',
          'Штраф тебе -120, с вещами на выход!',
        ]);
      case 'barrel_fall':
        return pickRandom([
          'Эх, слетел с бочки... Минус 120!',
          'Не зашла карта, откатился на 760!',
          'Все 3 попытки мимо... Слетел!',
        ]);
      case 'dump_truck':
        return pickRandom([
          'Самосвал! 555 в пепел до нуля!',
          'Вот это самосвал! Всё сгорело!',
          '555! Обнулился под чистую!',
        ]);
    }
  } else {
    switch (event) {
      case 'win_big':
        return pickRandom([
          'Всё строго по расчету.',
          'Благодарю за очки.',
          'Точный расчет.',
          'В копилочку.',
        ]);
      case 'win_normal':
        return pickRandom(['Забираю.', 'Моя взятка.', 'По плану.']);
      case 'loss_heavy':
        return pickRandom([
          'Неприятный сюрприз.',
          'Запомню этот ход.',
          'Рискованно сыграно.',
        ]);
      case 'marriage':
        return pickRandom([
          'Козыри в игре. Дело серьезное.',
          'Серьезная заявка.',
          'Проверим масть.',
        ]);
      case 'pass':
        return pickRandom([
          'Риск неоправдан. Пас.',
          'Не в этот раз. Пас.',
          'Пас.',
        ]);
      case 'barrel_enter':
        return pickRandom([
          'Выхожу на бочку. Точный расчёт на 120.',
          'Позиция на бочке зафиксирована.',
          '880 очков. Финишная прямая.',
        ]);
      case 'barrel_bump':
        return pickRandom([
          'Бочка освобождена. Штраф сопернику -120.',
          'Точный расчёт — сталкиваю с бочки.',
          'Место на бочке занято. Откат на 760.',
        ]);
      case 'barrel_fall':
        return pickRandom([
          'Три попытки исчерпаны. Откат на 760.',
          'Срыв заказа на бочке. Штраф -120.',
          'Не удалось набрать 120. Слетел.',
        ]);
      case 'dump_truck':
        return pickRandom([
          'Самосвал. Счёт обнулился.',
          'Ровно 555 — сброс до нуля по конвенции.',
          'Самосвал сработал строго по правилам.',
        ]);
    }
  }
}

function pickRandom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}
