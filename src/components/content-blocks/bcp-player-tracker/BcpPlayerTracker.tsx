'use client'

import { useCallback, useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faRotateRight } from '@fortawesome/free-solid-svg-icons'
import { ContentBlock, BcpTrackerLabels } from '@/types/content'
import { BCP_EVENT_URL, MatchOutcome, TrackedMatch, TrackerSnapshot, fetchTrackerSnapshot } from '@/lib/bcp'
import { trackEvent } from '@/lib/analytics/track'

interface BcpPlayerTrackerProps {
  block: ContentBlock & { type: 'bcp_player_tracker' }
  locale: string
}

const OUTCOME_CLASSES: Record<MatchOutcome, string> = {
  win: 'border-gold bg-gold text-charcoal',
  draw: 'border-charcoal bg-cream text-charcoal',
  loss: 'border-charcoal bg-charcoal text-cream',
  in_progress: 'border-dashed border-charcoal-light text-charcoal-light',
}

function outcomeLabel(outcome: MatchOutcome, labels: BcpTrackerLabels): string {
  return { win: labels.win, draw: labels.draw, loss: labels.loss, in_progress: labels.in_progress }[outcome]
}

function MatchCell({ match, labels }: { match: TrackedMatch | undefined; labels: BcpTrackerLabels }) {
  if (!match) {
    return <span className="text-charcoal-light" data-testid="bcp-no-match">{labels.no_match}</span>
  }
  const done = match.outcome !== 'in_progress'
  return (
    <div className="flex flex-col items-center gap-1.5 text-center" data-testid="bcp-match" data-outcome={match.outcome}>
      <div className="leading-snug">
        <div className="font-semibold md:text-base" data-testid="bcp-opponent">{match.opponentName}</div>
        <div className="text-xs md:text-sm text-charcoal-light" data-testid="bcp-opponent-team">{match.opponentTeam}</div>
      </div>
      <div
        className={`inline-flex flex-wrap justify-center items-baseline gap-x-1 md:gap-x-2 px-1.5 md:px-3 py-0.5 rounded-full border-2 text-xs md:text-sm font-semibold ${OUTCOME_CLASSES[match.outcome]}`}
        data-testid="bcp-result"
      >
        <span data-testid="bcp-outcome">{outcomeLabel(match.outcome, labels)}</span>
        {done && (
          <span className="tabular-nums" data-testid="bcp-score">{match.points ?? '–'} – {match.opponentPoints ?? '–'}</span>
        )}
      </div>
    </div>
  )
}

export default function BcpPlayerTracker({ block, locale }: BcpPlayerTrackerProps) {
  const { event_id: eventId, players, tracker_labels: labels } = block
  const [snapshot, setSnapshot] = useState<TrackerSnapshot | undefined>(block.trackerSnapshot)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  // The update time is shown only after mount, because the time zone of the build and the browser can differ
  const [mounted, setMounted] = useState(false)

  const refresh = useCallback(async () => {
    if (!eventId || !players) return
    setLoading(true)
    setFailed(false)
    try {
      setSnapshot(await fetchTrackerSnapshot(eventId, players.map((p) => p.bcp_user_id)))
    } catch {
      // The last loaded results stay on the page
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [eventId, players])

  useEffect(() => {
    setMounted(true)
    refresh()
  }, [refresh])

  if (!eventId || !players?.length || !labels) return null

  const onRefreshClick = () => {
    trackEvent('bcp_tracker_refresh', { event: eventId })
    refresh()
  }

  const rounds = snapshot?.rounds ?? []
  const updatedAt = mounted && snapshot
    ? new Date(snapshot.fetchedAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
    : null

  return (
    <div data-testid="bcp-tracker">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3">
        <p className="text-sm text-charcoal-light min-h-5" data-testid="bcp-last-updated">
          {updatedAt && labels.last_updated.replace('{time}', updatedAt)}
        </p>
        <button
          type="button"
          onClick={onRefreshClick}
          disabled={loading}
          className="inline-flex items-center gap-2 min-h-11 px-4 border-3 border-charcoal font-display cursor-pointer hover:bg-charcoal hover:text-cream disabled:opacity-60 disabled:cursor-wait"
          data-testid="bcp-refresh"
        >
          <FontAwesomeIcon icon={faRotateRight} className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {loading ? labels.refreshing : labels.refresh}
        </button>
      </div>

      {failed && (
        <p role="alert" className="mb-3 px-4 py-3 bg-red text-cream font-semibold" data-testid="bcp-error">{labels.error}</p>
      )}

      {rounds.length > 0 ? (
        <div className="bg-white overflow-x-auto">
          <table className="w-full text-sm table-fixed" data-testid="bcp-table">
            <colgroup>
              <col className="w-[5.5rem] md:w-40" />
              {players.map((player) => <col key={player.bcp_user_id} />)}
            </colgroup>
            <thead className="bg-charcoal text-cream">
              <tr>
                <td />
                {players.map((player) => (
                  <th key={player.bcp_user_id} scope="col" className="px-2 md:px-4 py-3 text-center align-top leading-snug" data-testid="bcp-player">
                    <div className="font-display font-normal text-base md:text-xl leading-tight" data-testid="bcp-player-name">{player.name}</div>
                    <div className="mt-1 text-xs md:text-sm font-normal text-gold" data-testid="bcp-player-team">{player.team}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rounds.map((round, index) => {
                const newDay = index > 0 && rounds[index - 1].day !== round.day
                return (
                  <tr
                    key={round.round}
                    className={`align-top ${newDay ? 'border-t-3 border-charcoal' : 'border-t border-charcoal/20'}`}
                    data-testid="bcp-round"
                    data-day={round.day}
                  >
                    <th scope="row" className="px-2 md:px-4 py-3 text-center text-xs md:text-sm font-semibold" data-testid="bcp-round-label">
                      {labels.round_label.replace('{day}', String(round.day)).replace('{round}', String(round.round))}
                    </th>
                    {players.map((player) => (
                      <td key={player.bcp_user_id} className="px-2 md:px-4 py-3 text-center break-words">
                        <MatchCell match={round.matches[player.bcp_user_id]} labels={labels} />
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        !loading && <p data-testid="bcp-no-rounds">{labels.no_rounds}</p>
      )}

      <p className="mt-2">
        <a href={`${BCP_EVENT_URL}/${eventId}`} target="_blank" rel="noopener" className="inline-flex items-center min-h-11 font-semibold underline underline-offset-4 hover:no-underline" data-testid="bcp-event-link">
          {labels.event_link}
        </a>
      </p>
    </div>
  )
}
