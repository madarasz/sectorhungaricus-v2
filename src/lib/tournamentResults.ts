import resultsData from '../../scripts/results.json'
import { TournamentSeason } from '@/types/content'

const TOP_TEAMS_COUNT = 10
const TEAM_MIN_TIMES_PLAYED = 3
// Season id of the all-time results, set by scripts/get_tournament_points.ts
const ALL_TIME_SEASON_ID = 'all-time'

function countBy(values: string[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}

// Most played teams first. A tie at the cutoff makes the list longer.
export function topTeams(played: string[]): { name: string; count: number }[] {
  const teams = [...countBy(played)]
    .map(([name, count]) => ({ name, count }))
    .filter(({ count }) => count >= TEAM_MIN_TIMES_PLAYED)
    .sort((a, b) => b.count - a.count)
  const cutoff = teams[TOP_TEAMS_COUNT - 1]?.count ?? 0
  return teams.filter(({ count }) => count >= cutoff)
}

// ELO results of each season, newest first and all-time last. Only the data that the page shows.
export function getTournamentSeasons(): TournamentSeason[] {
  return resultsData.seasons.map((season) => {
    const played = season.players.flatMap((player) => player.tournaments)
    const playerCounts = countBy(played.map(({ name }) => name))
    return {
      id: season.id,
      allTime: season.id === ALL_TIME_SEASON_ID,
      minTournaments: season.min_tournaments,
      players: season.players.map(({ id, name, elo, wins, draws, losses, tournaments }) => ({
        id, name, elo, wins, draws, losses, tournaments: tournaments.length,
      })),
      tournaments: season.tournaments.map(({ name, bcp_id }) => ({ name, bcp_id, players: playerCounts.get(name) ?? 0 })),
      teams: topTeams(played.map(({ faction }) => faction)),
    }
  })
}
