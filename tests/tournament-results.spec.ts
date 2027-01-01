import { test, expect } from './fixtures';
import { getTournamentSeasons, topTeams } from '@/lib/tournamentResults';
import { fillTemplate, resultsBlock, tournamentSeasons } from './helpers/content';

const TOP_PLAYERS_COUNT = 16;
const seasons = tournamentSeasons();

test.describe('Tournament results data', () => {
  test('most played teams: at least 3 times played, top 10, longer with a tie at the cutoff', () => {
    const played = (count: number, name: string) => Array<string>(count).fill(name);
    expect(topTeams([...played(2, 'rare'), ...played(3, 'b'), ...played(5, 'a')])).toEqual([{ name: 'a', count: 5 }, { name: 'b', count: 3 }]);

    const nine = Array.from({ length: 9 }, (_, i) => played(10, `team ${i}`)).flat();
    const names = topTeams([...nine, ...played(4, 'tie 1'), ...played(4, 'tie 2'), ...played(3, 'below')]).map(({ name }) => name);
    expect(names).toHaveLength(11);
    expect(names).not.toContain('below');
  });
});

test.describe('Tournament results page', () => {
  test('switches change the season, the list and the players with fewer tournaments', async ({ page }) => {
    const { winners, results_labels: labels } = resultsBlock('en');
    await page.goto('/en/kill-team/tournament-results/');

    const rows = page.getByTestId('results-table').locator('tbody tr');
    const count = page.getByTestId('results-count');
    const seasonButtons = page.getByTestId('season-switch').getByRole('button');
    const listButton = (value: string) => page.getByTestId('list-switch').locator(`[data-value="${value}"]`);
    const checkbox = page.getByTestId('include-all-players');
    const countText = (shown: number, total: number) => fillTemplate(labels.player_count, { shown, total });

    await expect(page.getByTestId('invitational-winners').locator('dt')).toHaveText(winners.map(({ season }) => season));
    await expect(page.getByTestId('invitational-winners').locator('dd')).toHaveText(winners.map(({ name }) => name));

    // The newest season and the top 16 show by default
    await expect(seasonButtons).toHaveCount(seasons.length);
    await expect(seasonButtons.first()).toHaveAttribute('aria-pressed', 'true');
    const topCount = Math.min(TOP_PLAYERS_COUNT, seasons[0].eligiblePlayers);
    await expect(rows).toHaveCount(topCount);
    await expect(count).toHaveText(countText(topCount, seasons[0].eligiblePlayers));

    await listButton('all').click();
    await expect(listButton('all')).toHaveAttribute('aria-pressed', 'true');

    const teams = getTournamentSeasons().map((season) => season.teams);
    for (const [index, season] of seasons.entries()) {
      await seasonButtons.nth(index).click();
      await expect(rows).toHaveCount(season.eligiblePlayers);
      await expect(count).toHaveText(countText(season.eligiblePlayers, season.eligiblePlayers));

      // Concluded tournaments and most played teams of the season
      const tournaments = page.getByTestId('concluded-tournaments');
      await expect(tournaments.getByRole('link')).toHaveText(season.tournaments.map(({ name }) => name));
      await expect(tournaments.getByTestId('tournament-players')).toHaveText(
        season.tournaments.map(({ players }) => fillTemplate(labels.tournament_players, { count: players })));
      await expect(page.getByTestId('team-name')).toHaveText(teams[index].map(({ name }) => name));
      await expect(page.getByTestId('team-count')).toHaveText(teams[index].map(({ count: played }) => String(played)));

      // With a minimum of 1 tournament there is nothing to include
      if (season.minTournaments <= 1) {
        await expect(checkbox).toHaveCount(0);
        continue;
      }
      await expect(page.getByLabel(fillTemplate(labels.include_all, { min: season.minTournaments }))).not.toBeChecked();
      await checkbox.check();
      await expect(rows).toHaveCount(season.allPlayers);
      await checkbox.uncheck();
      await expect(rows).toHaveCount(season.eligiblePlayers);
    }

    await listButton('top').click();
    await expect(rows).toHaveCount(Math.min(TOP_PLAYERS_COUNT, seasons.at(-1)!.eligiblePlayers));
  });

  test('bars are proportional to the number of times played', async ({ page }) => {
    await page.goto('/en/kill-team/tournament-results/');
    const [{ teams }] = getTournamentSeasons();
    const widths = await page.getByTestId('team-bar').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width));
    expect(widths).toHaveLength(teams.length);
    for (const [index, { count }] of teams.entries()) {
      expect(widths[index] / widths[0]).toBeCloseTo(count / teams[0].count, 1);
    }
  });

  test('Hungarian page uses Hungarian labels', async ({ page }) => {
    const { results_labels: labels } = resultsBlock('hu');
    await page.goto('/hu/kill-team/tournament-results/');
    const results = page.getByTestId('tournament-results');
    await expect(results.getByRole('heading')).toHaveText([labels.winners_title, labels.tournaments_title, labels.teams_title]);
    await expect(results.getByRole('columnheader')).toHaveText([
      labels.col_position, labels.col_player, labels.col_elo, labels.col_record, labels.col_tournaments,
    ]);
    await expect(page.getByTestId('season-switch').getByRole('button').last()).toHaveText(labels.all_time);
  });
});
