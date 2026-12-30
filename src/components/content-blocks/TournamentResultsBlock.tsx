'use client'

import { useState } from 'react'
import { ContentBlock } from '@/types/content'

const TOP_PLAYERS_COUNT = 16
// Width of the longest bar in percent, so its number has space at the end
const LONGEST_BAR = 88

interface TournamentResultsBlockProps {
  block: ContentBlock & { type: 'tournament_results' }
}

interface SwitchProps {
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  testId: string
}

function Switch({ label, options, value, onChange, testId }: SwitchProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap border-3 border-charcoal bg-white" data-testid={testId}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`flex-1 min-h-11 px-4 md:px-5 font-display whitespace-nowrap cursor-pointer focus-visible:-outline-offset-5 ${option.value === value ? 'bg-charcoal text-cream' : 'hover:bg-cream'}`}
          data-value={option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export default function TournamentResultsBlock({ block }: TournamentResultsBlockProps) {
  const { results_labels: labels, seasons = [], winners = [] } = block
  // The newest season is the first one
  const [seasonId, setSeasonId] = useState(seasons[0]?.id)
  const [list, setList] = useState('top')
  const [includeAll, setIncludeAll] = useState(false)

  const season = seasons.find(({ id }) => id === seasonId)
  if (!labels || !season) return null

  const players = includeAll ? season.players : season.players.filter(({ tournaments }) => tournaments >= season.minTournaments)
  const shownPlayers = list === 'top' ? players.slice(0, TOP_PLAYERS_COUNT) : players
  const mostPlayed = season.teams[0]?.count

  return (
    <div className="space-y-10 lg:space-y-14" data-testid="tournament-results">
      <div className="space-y-6">
        {winners.length > 0 && (
          <section className="bg-red text-white p-4 md:px-8 md:py-5 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2" data-testid="invitational-winners">
            <h2 className="text-xl md:text-2xl">{labels.winners_title}</h2>
            <dl className="flex flex-wrap gap-x-5 md:gap-x-8 gap-y-1">
              {winners.map(({ season: year, name }) => (
                <div key={year} className="flex items-baseline gap-2 md:gap-2.5">
                  <dt className="text-lg">{year}</dt>
                  <dd className="font-display text-2xl md:text-3xl">{name}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="grid gap-3 md:flex md:flex-wrap md:items-center md:gap-x-7">
          <Switch
            label={labels.season}
            options={seasons.map(({ id, allTime }) => ({ value: id, label: allTime ? labels.all_time : id }))}
            value={season.id}
            onChange={setSeasonId}
            testId="season-switch"
          />
          <Switch
            label={labels.list}
            options={[
              { value: 'top', label: labels.list_top.replace('{count}', String(TOP_PLAYERS_COUNT)) },
              { value: 'all', label: labels.list_all },
            ]}
            value={list}
            onChange={setList}
            testId="list-switch"
          />
          {/* With a minimum of 1 tournament all players are in the ranking */}
          {season.minTournaments > 1 && (
            <label className="inline-flex items-center gap-3 min-h-11 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAll}
                onChange={(e) => setIncludeAll(e.target.checked)}
                className="w-5 h-5 shrink-0 accent-charcoal"
                data-testid="include-all-players"
              />
              {labels.include_all.replace('{min}', String(season.minTournaments))}
            </label>
          )}
        </div>

        <div>
          <table className="w-full text-left" data-testid="results-table">
            <thead className="text-sm">
              <tr className="border-b border-charcoal/30 *:py-2.5 *:font-semibold">
                <th scope="col" className="w-9 md:w-14">{labels.col_position}</th>
                <th scope="col" className="pr-3">{labels.col_player}</th>
                <th scope="col" className="pr-3 md:w-32">{labels.col_elo}</th>
                <th scope="col" className="text-right md:text-left md:w-32">{labels.col_record}</th>
                <th scope="col" className="hidden md:table-cell md:w-36 text-right">{labels.col_tournaments}</th>
              </tr>
            </thead>
            <tbody>
              {shownPlayers.map((player) => (
                <tr key={player.id} className="border-b border-charcoal/20 *:py-2.5">
                  {/* Players with the same ELO have the same position */}
                  <td className="font-display text-lg">{players.findIndex(({ elo }) => elo === player.elo) + 1}</td>
                  <td className="pr-3">{player.name}</td>
                  <td className="pr-3 font-display text-lg">{player.elo}</td>
                  <td className="text-right md:text-left whitespace-nowrap">{player.wins}–{player.draws}–{player.losses}</td>
                  <td className="hidden md:table-cell text-right">{player.tournaments}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-sm text-charcoal/75" aria-live="polite" data-testid="results-count">
            {labels.player_count.replace('{shown}', String(shownPlayers.length)).replace('{total}', String(players.length))}
          </p>
        </div>
      </div>

      <section>
        <h2 className="text-2xl md:text-4xl mb-4">{labels.tournaments_title}</h2>
        <ul className="border-t border-charcoal/20" data-testid="concluded-tournaments">
          {season.tournaments.map((tournament) => (
            <li key={tournament.bcp_id} className="flex items-center justify-between gap-5 border-b border-charcoal/20">
              <a
                href={`https://www.bestcoastpairings.com/event/${tournament.bcp_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 font-semibold underline underline-offset-4 hover:no-underline"
              >
                {tournament.name}
              </a>
              <span className="shrink-0 text-charcoal/75" data-testid="tournament-players">
                {labels.tournament_players.replace('{count}', String(tournament.players))}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {season.teams.length > 0 && (
        <section className="bg-charcoal text-cream p-5 md:p-9">
          <h2 className="text-2xl md:text-4xl mb-5">{labels.teams_title}</h2>
          <ul className="grid gap-3 xl:gap-2" data-testid="most-played-teams">
            {season.teams.map(({ name, count }) => (
              // The name is above the bar, and in the bar on desktop
              <li key={name} className="grid gap-1 xl:relative">
                <span className="font-semibold xl:absolute xl:left-5 xl:top-1/2 xl:-translate-y-1/2 xl:text-charcoal" data-testid="team-name">{name}</span>
                <span className="flex items-center gap-3.5">
                  <span className="h-5 xl:h-11 rounded-full bg-gold" style={{ width: `${(count / mostPlayed) * LONGEST_BAR}%` }} data-testid="team-bar" />
                  <span className="font-display text-lg xl:text-xl leading-none" data-testid="team-count">{count}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
