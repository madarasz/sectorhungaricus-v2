// Best Coast Pairings (BCP) API: event data and pairings of selected players, and the search for bookable events.
// Used at build time (snapshot in the static page) and in the browser (refresh).

export const BCP_API_URL = 'https://newprod-api.bestcoastpairings.com/v1'
export const BCP_EVENT_URL = 'https://www.bestcoastpairings.com/event'

// A website that does not answer must not stop the build or the refresh of a page
export const REQUEST_TIMEOUT_MS = 15_000

const BCP_HEADERS = {
  'client-id': 'web-app',
  env: 'bcp',
  'content-type': 'application/json',
}

export interface BcpEvent {
  numberOfRounds?: number
  timeZone?: string
}

interface BcpPairingPlayer {
  user?: { id?: string; firstName?: string; lastName?: string }
  faction?: string
}

interface BcpGame {
  // 2 = win, 1 = draw, 0 = loss
  result?: number
  points?: number
}

export interface BcpPairing {
  round?: number
  isDone?: boolean
  created_at?: string
  player1?: BcpPairingPlayer
  player2?: BcpPairingPlayer
  player1Game?: BcpGame
  player2Game?: BcpGame
}

export type MatchOutcome = 'win' | 'draw' | 'loss' | 'in_progress'

export interface TrackedMatch {
  opponentName: string
  opponentTeam: string
  outcome: MatchOutcome
  points?: number
  opponentPoints?: number
}

export interface TrackedRound {
  round: number
  // Day of the event, from 1. Rounds paired on the same date (in the event time zone) are on the same day.
  day: number
  // Match of each tracked player in this round, by BCP user ID. Missing when the player has no pairing.
  matches: Record<string, TrackedMatch>
}

export interface TrackerSnapshot {
  // ISO time of the fetch
  fetchedAt: string
  rounds: TrackedRound[]
}

async function bcpGet<T>(path: string): Promise<T> {
  // In the browser the results must be fresh. At build time 'no-store' would make the page dynamic, which static
  // export does not allow, and 'force-cache' would keep old results in the Next.js data cache between builds.
  // Without a cache option Next.js fetches once in each build.
  const options: RequestInit = typeof window === 'undefined' ? { headers: BCP_HEADERS } : { headers: BCP_HEADERS, cache: 'no-store' }
  const response = await fetch(`${BCP_API_URL}${path}`, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  if (!response.ok) {
    throw new Error(`BCP request failed: ${path}: ${response.status} ${response.statusText}`)
  }
  return response.json() as Promise<T>
}

function playerName(player: BcpPairingPlayer | undefined): string {
  return `${player?.user?.firstName ?? ''} ${player?.user?.lastName ?? ''}`.replace(/\s+/g, ' ').trim()
}

const OUTCOMES: Record<number, MatchOutcome> = { 2: 'win', 1: 'draw', 0: 'loss' }

// Match of the player in the pairings of one round, or undefined if the player is not in a pairing
export function findMatch(pairings: BcpPairing[], userId: string): TrackedMatch | undefined {
  for (const pairing of pairings) {
    const sides = [
      { own: pairing.player1, ownGame: pairing.player1Game, opponent: pairing.player2, opponentGame: pairing.player2Game },
      { own: pairing.player2, ownGame: pairing.player2Game, opponent: pairing.player1, opponentGame: pairing.player1Game },
    ]
    const side = sides.find((s) => s.own?.user?.id === userId)
    if (!side) continue

    const result = side.ownGame?.result
    const done = pairing.isDone === true && result !== undefined && result in OUTCOMES
    return {
      opponentName: playerName(side.opponent),
      opponentTeam: side.opponent?.faction ?? '',
      outcome: done ? OUTCOMES[result] : 'in_progress',
      ...(done ? { points: side.ownGame?.points, opponentPoints: side.opponentGame?.points } : {}),
    }
  }
  return undefined
}

// Calendar date (YYYY-MM-DD) of an ISO time in the given time zone
export function localDate(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}

// Earliest pairing creation time of a round
function roundStart(pairings: BcpPairing[]): string | undefined {
  return pairings.map((p) => p.created_at).filter((t): t is string => !!t).sort()[0]
}

// Rounds with the matches of the tracked players, numbered by event day.
// pairingsByRound holds only the rounds that have pairings.
export function buildRounds(pairingsByRound: Map<number, BcpPairing[]>, userIds: string[], timeZone: string): TrackedRound[] {
  const rounds = [...pairingsByRound.entries()].sort(([a], [b]) => a - b)
  const dates = rounds.map(([, pairings]) => {
    const start = roundStart(pairings)
    return start ? localDate(start, timeZone) : ''
  })
  const days = [...new Set(dates.filter(Boolean))].sort()

  return rounds.map(([round, pairings], index) => {
    const matches: Record<string, TrackedMatch> = {}
    for (const userId of userIds) {
      const match = findMatch(pairings, userId)
      if (match) matches[userId] = match
    }
    // A round without a creation time is on the day of the round before it
    const day = dates[index] ? days.indexOf(dates[index]) + 1 : Math.max(days.length, 1)
    return { round, day, matches }
  })
}

export async function fetchEvent(eventId: string): Promise<BcpEvent> {
  return bcpGet<BcpEvent>(`/events/${eventId}`)
}

const KILL_TEAM_GAME_SYSTEM_ID = 'kQGCslQaL7'

export interface BcpSearchResult {
  id: string
  // ISO start time
  eventDate: string
}

// Kill Team events between two dates (YYYY-MM-DD or ISO time) that contain the search text
export async function searchEvents(searchString: string, startDate: string, endDate: string): Promise<BcpSearchResult[]> {
  const query = new URLSearchParams({
    gameSystemId: KILL_TEAM_GAME_SYSTEM_ID,
    searchString,
    startDate,
    endDate,
    sortKey: 'eventDate',
    sortAscending: 'true',
    limit: '100',
  })
  const { data } = await bcpGet<{ data?: BcpSearchResult[] }>(`/events?${query}`)
  return (data ?? []).map(({ id, eventDate }) => ({ id, eventDate }))
}

export async function fetchRoundPairings(eventId: string, round: number): Promise<BcpPairing[]> {
  const data = await bcpGet<{ active?: BcpPairing[] }>(
    `/events/${eventId}/pairings?eventId=${eventId}&round=${round}&pairingType=Pairing`
  )
  return data.active ?? []
}

// Loads all rounds of the event and keeps the matches of the tracked players
export async function fetchTrackerSnapshot(eventId: string, userIds: string[]): Promise<TrackerSnapshot> {
  const event = await fetchEvent(eventId)
  if (!event.numberOfRounds || !event.timeZone) {
    throw new Error(`BCP event ${eventId} has no number of rounds or time zone`)
  }
  const roundNumbers = Array.from({ length: event.numberOfRounds }, (_, i) => i + 1)
  const allPairings = await Promise.all(roundNumbers.map((round) => fetchRoundPairings(eventId, round)))

  const pairingsByRound = new Map<number, BcpPairing[]>()
  roundNumbers.forEach((round, i) => {
    if (allPairings[i].length) pairingsByRound.set(round, allPairings[i])
  })

  return {
    fetchedAt: new Date().toISOString(),
    rounds: buildRounds(pairingsByRound, userIds, event.timeZone),
  }
}
