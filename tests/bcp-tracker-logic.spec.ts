import { test, expect } from './fixtures';
import { buildRounds, findMatch, type BcpPairing } from '@/lib/bcp';
import { bcpFixture, fixtureMatch } from './helpers/bcp';
import { bcpTracker } from './helpers/content';

// These tests check the BCP result logic without a browser; the tracker spec checks the page

const fixture = bcpFixture();
const { players } = bcpTracker('en');
const pairingsByRound = () =>
  new Map(Object.entries(fixture.rounds).map(([round, pairings]) => [Number(round), pairings]));

test.describe('BCP player tracker logic', () => {
  test('finds the match of a player on both sides of a pairing, with the opponent and the scores', () => {
    for (const [round, pairings] of Object.entries(fixture.rounds)) {
      for (const { bcp_user_id } of players) {
        const expected = fixtureMatch(fixture, Number(round), bcp_user_id)!;
        const match = findMatch(pairings, bcp_user_id)!;
        expect(match.opponentName).toBe(expected.opponentName);
        expect(match.opponentTeam).toBe(expected.opponentTeam);
        expect(match.outcome).toBe({ 2: 'win', 1: 'draw', 0: 'loss' }[expected.result!]);
        expect(match.points).toBe(expected.points);
        expect(match.opponentPoints).toBe(expected.opponentPoints);
      }
    }
    // The fixture must have the tracked players as player1 and as player2
    const sides = Object.values(fixture.rounds).flat().flatMap((p) =>
      players.flatMap(({ bcp_user_id }) => [p.player1?.user?.id === bcp_user_id && 1, p.player2?.user?.id === bcp_user_id && 2]));
    expect(sides).toContain(1);
    expect(sides).toContain(2);
  });

  test('a pairing that is not done is in progress, without scores', () => {
    const [pairing] = fixture.rounds['1'].filter((p) => p.player1?.user?.id === players[0].bcp_user_id || p.player2?.user?.id === players[0].bcp_user_id);
    const match = findMatch([{ ...pairing, isDone: false }], players[0].bcp_user_id)!;
    expect(match.outcome).toBe('in_progress');
    expect(match.points).toBeUndefined();
  });

  test('a player without a pairing has no match', () => {
    const other: BcpPairing[] = fixture.rounds['1'].filter((p) =>
      !players.some(({ bcp_user_id }) => p.player1?.user?.id === bcp_user_id || p.player2?.user?.id === bcp_user_id));
    expect(other.length).toBeGreaterThan(0);
    expect(findMatch(other, players[0].bcp_user_id)).toBeUndefined();
  });

  test('rounds paired on the same date in the event time zone are on the same day', () => {
    const rounds = buildRounds(pairingsByRound(), players.map((p) => p.bcp_user_id), fixture.event.timeZone);
    const dates = rounds.map(({ round }) => {
      const created = fixture.rounds[String(round)].map((p) => p.created_at!).sort()[0];
      return new Intl.DateTimeFormat('en-CA', { timeZone: fixture.event.timeZone }).format(new Date(created));
    });
    const distinctDates = [...new Set(dates)].sort();

    expect(rounds.map((r) => r.round)).toEqual(Object.keys(fixture.rounds).map(Number).sort((a, b) => a - b));
    rounds.forEach((round, i) => expect(round.day).toBe(distinctDates.indexOf(dates[i]) + 1));
    expect(distinctDates.length).toBeGreaterThan(1);
    for (const round of rounds) {
      expect(Object.keys(round.matches).sort()).toEqual(players.map((p) => p.bcp_user_id).sort());
    }
  });
});
