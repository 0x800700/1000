import { describe, expect, it } from 'vitest';
import { createThousandDeck } from '../../utils/deck';
import {
  applyDealRound,
  createInitialGameState,
  createInitialPlayers,
  gameReducer,
  MAX_PLAYER_NAME_LENGTH,
  migrateSavedGameState,
} from '../gameReducer';

describe('gameReducer', () => {
  it('starts round 1 with left (Васька) on 100 and bottom (Вы) as first bidder', () => {
    const state = createInitialGameState(createThousandDeck());
    expect(state.hundredStarter).toBe('left');
    expect(state.bidding.highestBidder).toBe('left');
    expect(state.bidding.currentBid).toBe(100);
    expect(state.bidding.activeBidder).toBe('bottom');
  });

  it('starts round at 120 when hundredStarter sits on the barrel', () => {
    const players = createInitialPlayers();
    players.bottom.score = 880;
    players.bottom.barrelCount = 1;

    const next = applyDealRound(
      {
        players,
        hundredStarter: 'left',
        hasDealtInitial: true,
        allTricksByRound: {},
        rounds: [],
      },
      { isRedeal: false, deck: createThousandDeck() }
    );
    expect(next.hundredStarter).toBe('bottom');
    expect(next.bidding.currentBid).toBe(120);
    expect(next.bidding.speeches.bottom?.text).toContain('120!');
  });

  it('blocks bidding when a redeal modal is open', () => {
    const initial = createInitialGameState(createThousandDeck());
    const withPrompt = gameReducer(initial, {
      type: 'DEV_PATCH_STATE',
      patch: {
        redealPrompt: {
          active: true,
          reason: 'weak_hand',
          player: 'bottom',
          points: 5,
        },
      },
    });
    const afterBid = gameReducer(withPrompt, {
      type: 'PLACE_BID',
      bidder: 'bottom',
      amount: 105,
    });
    expect(afterBid.bidding.currentBid).toBe(100);
    expect(afterBid.bidding.activeBidder).toBe('bottom');
  });

  it('clears allTricksByRound and rounds on RESTART_GAME', () => {
    const initial = createInitialGameState(createThousandDeck());
    const dirty = gameReducer(initial, {
      type: 'DEV_PATCH_STATE',
      patch: {
        rounds: [{ round: 1, scores: { bottom: 100, left: 20, right: 10 } }],
        allTricksByRound: { 1: [] },
      },
    });
    const restarted = gameReducer(dirty, { type: 'RESTART_GAME', deck: createThousandDeck() });
    expect(restarted.rounds).toEqual([]);
    expect(restarted.allTricksByRound).toEqual({});
  });

  it('swaps selected discard targets between left and right opponents', () => {
    const initial = createInitialGameState(createThousandDeck());
    const [c1, c2] = initial.hands.bottom;
    const discarding = gameReducer(initial, {
      type: 'DEV_PATCH_STATE',
      patch: {
        gamePhase: 'discarding',
        bidding: { ...initial.bidding, highestBidder: 'bottom' },
        discardState: { selectedCardIds: [c1.id, c2.id], finalBid: 100 },
      },
    });
    const swapped = gameReducer(discarding, { type: 'SWAP_DISCARD_TARGETS' });
    expect(swapped.discardState.selectedCardIds).toEqual([c2.id, c1.id]);

    const started = gameReducer(swapped, { type: 'START_PLAYER_DISCARD' });
    expect(started.discardFly.playerDiscardLeft?.id).toBe(c2.id);
    expect(started.discardFly.playerDiscardRight?.id).toBe(c1.id);
  });

  it('renames players, trims whitespace, ignores empty input, and syncs active snapshots', () => {
    const initial = createInitialGameState(createThousandDeck());
    const card = initial.hands.left[0];
    const withSnapshots = gameReducer(initial, {
      type: 'DEV_PATCH_STATE',
      patch: {
        trickCards: [
          { playerId: 'left', playerName: 'Васька', card, rotation: 0, offsetX: 0, offsetY: 0 },
        ],
        opponentTalonState: {
          winner: 'left',
          winnerName: 'Васька',
          finalBid: 100,
          points: 15,
          talonCards: [],
        },
        redealPrompt: {
          active: true,
          reason: 'four_nines',
          player: 'left',
          playerName: 'Васька',
        },
      },
    });

    const renamed = gameReducer(withSnapshots, {
      type: 'RENAME_PLAYER',
      position: 'left',
      name: '  Петрович  ',
    });
    expect(renamed.players.left.name).toBe('Петрович');
    expect(renamed.trickCards[0].playerName).toBe('Петрович');
    expect(renamed.opponentTalonState?.winnerName).toBe('Петрович');
    expect(renamed.redealPrompt?.playerName).toBe('Петрович');

    const emptyIgnored = gameReducer(renamed, {
      type: 'RENAME_PLAYER',
      position: 'left',
      name: '   ',
    });
    expect(emptyIgnored.players.left.name).toBe('Петрович');

    const longName = 'ОченьДлинноеИмяИгрокаКотороеНадоОбрезать';
    const truncated = gameReducer(renamed, {
      type: 'RENAME_PLAYER',
      position: 'right',
      name: longName,
    });
    expect(truncated.players.right.name.length).toBe(MAX_PLAYER_NAME_LENGTH);
  });

  it('preserves custom player names on RESTART_GAME', () => {
    const initial = createInitialGameState(createThousandDeck());
    const r1 = gameReducer(initial, { type: 'RENAME_PLAYER', position: 'bottom', name: 'Алексей' });
    const r2 = gameReducer(r1, { type: 'RENAME_PLAYER', position: 'left', name: 'Борис' });
    const restarted = gameReducer(r2, { type: 'RESTART_GAME', deck: createThousandDeck() });

    expect(restarted.players.bottom.name).toBe('Алексей');
    expect(restarted.players.left.name).toBe('Борис');
    expect(restarted.players.right.name).toBe('Духовитый');
  });

  it('migrates legacy .png/.jpg asset paths to .webp when loading saved state', () => {
    const initial = createInitialGameState(createThousandDeck());
    const legacy = {
      ...initial,
      players: {
        ...initial.players,
        left: { ...initial.players.left, avatar: '/avatars/vaska.png' },
        right: { ...initial.players.right, avatar: '/avatars/duhovity.png' },
        bottom: { ...initial.players.bottom, avatar: '/avatars/player.png' },
      },
      hands: {
        ...initial.hands,
        bottom: initial.hands.bottom.map((c) => ({
          ...c,
          image: c.image.replace('.webp', '.png'),
        })),
      },
      talon: initial.talon.map((c) => ({
        ...c,
        image: c.image.replace('.webp', '.png'),
      })),
    };

    const migrated = migrateSavedGameState(legacy);
    expect(migrated.players.left.avatar).toBe('/avatars/vaska.webp');
    expect(migrated.players.right.avatar).toBe('/avatars/duhovity.webp');
    expect(migrated.players.bottom.avatar).toBe('/avatars/player.webp');
    expect(migrated.hands.bottom.every((c) => c.image.endsWith('.webp'))).toBe(true);
    expect(migrated.talon.every((c) => c.image.endsWith('.webp'))).toBe(true);
  });
});
