import { test, expect, Locator } from './fixtures';
import { BcpFixture, bcpFixture, failBcp, fixtureMatch, mockBcp } from './helpers/bcp';
import { Locale, TestBcpTracker, bcpTracker, fillTemplate } from './helpers/content';

// The BCP API answers come from tests/data/bcp-event.json (see tests/fixtures.ts)

const RESULT_LABEL = { 2: 'win', 1: 'draw', 0: 'loss' } as const;

async function expectRounds(table: Locator, tracker: TestBcpTracker, fixture: BcpFixture) {
  const roundNumbers = Object.keys(fixture.rounds).map(Number).sort((a, b) => a - b);
  const rows = table.getByTestId('bcp-round');
  await expect(rows).toHaveCount(roundNumbers.length);

  for (const [index, round] of roundNumbers.entries()) {
    const row = rows.nth(index);
    const day = Number(await row.getAttribute('data-day'));
    await expect(row.getByTestId('bcp-round-label')).toHaveText(fillTemplate(tracker.labels.round_label, { day, round }));

    for (const [column, player] of tracker.players.entries()) {
      const expected = fixtureMatch(fixture, round, player.bcp_user_id)!;
      const cell = row.getByRole('cell').nth(column);
      await expect(cell.getByTestId('bcp-opponent')).toHaveText(expected.opponentName);
      await expect(cell.getByTestId('bcp-opponent-team')).toHaveText(expected.opponentTeam!);
      if (expected.isDone) {
        await expect(cell.getByTestId('bcp-outcome')).toHaveText(tracker.labels[RESULT_LABEL[expected.result as 0 | 1 | 2]]);
        await expect(cell.getByTestId('bcp-score')).toHaveText(`${expected.points} – ${expected.opponentPoints}`);
      } else {
        await expect(cell.getByTestId('bcp-outcome')).toHaveText(tracker.labels.in_progress);
        await expect(cell.getByTestId('bcp-score')).toHaveCount(0);
      }
    }
  }
}

test.describe('BCP player tracker', () => {
  const locale: Locale = 'en';
  const tracker = bcpTracker(locale);

  test('shows the matches by round, refreshes them and keeps them when BCP fails', async ({ page }) => {
    const fixture = bcpFixture();
    await page.goto(`/${locale}${tracker.path}`);

    const table = page.getByTestId('bcp-table');
    await expect(page.getByTestId('bcp-player-name')).toHaveText(tracker.players.map((p) => p.name));
    await expect(page.getByTestId('bcp-player-team')).toHaveText(tracker.players.map((p) => p.team));
    await expectRounds(table, tracker, fixture);
    await expect(page.getByTestId('bcp-last-updated')).toContainText(fillTemplate(tracker.labels.last_updated, { time: '' }).trim());
    await expect(page.getByTestId('bcp-event-link')).toHaveAttribute('href', new RegExp(`${tracker.event_id}$`));

    // Rounds paired on a later date are on a later day
    const days = await table.getByTestId('bcp-round').evaluateAll((rows) => rows.map((r) => Number(r.getAttribute('data-day'))));
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(new Set(days).size).toBeGreaterThan(1);

    // A new round that is not finished: refresh shows it as in progress
    const lastRound = Math.max(...Object.keys(fixture.rounds).map(Number));
    const nextRound = fixture.rounds[String(lastRound)].map((p) => ({
      ...p,
      round: lastRound + 1,
      isDone: false,
      player1Game: { ...p.player1Game, result: 0, points: 0 },
      player2Game: { ...p.player2Game, result: 0, points: 0 },
    }));
    const updated: BcpFixture = { ...fixture, rounds: { ...fixture.rounds, [String(lastRound + 1)]: nextRound } };
    await mockBcp(page, updated);
    await page.getByTestId('bcp-refresh').click();
    await expectRounds(table, tracker, updated);
    await expect(page.getByTestId('bcp-refresh')).toHaveText(tracker.labels.refresh);

    // BCP fails: an error shows and the last results stay
    await failBcp(page);
    await page.getByTestId('bcp-refresh').click();
    await expect(page.getByTestId('bcp-error')).toHaveText(tracker.labels.error);
    await expect(table.getByTestId('bcp-round')).toHaveCount(Object.keys(updated.rounds).length);
  });
});
