// Event calendar of Metagames, for the reservation links.
// Used at build time (directly) and in the browser (through the relay netlify/functions/metagames-events.mts).

import { REQUEST_TIMEOUT_MS } from './bcp'

const CALENDAR_PAGE_URL = 'https://www.metagames.hu/versenynaptar'
export const METAGAMES_RELAY_URL = '/.netlify/functions/metagames-events'

export interface MetagamesEvent {
  id: number
  title: string
  // Time in Budapest without a time zone, for example 2026-12-07T18:00
  start: string
}

export function metagamesEventUrl(id: number): string {
  return `${CALENDAR_PAGE_URL}?esemeny=${id}`
}

// All events of the store between two dates (YYYY-MM-DD), also of other games. The relay has a fixed period.
export async function fetchMetagamesEvents(start: string, end: string): Promise<MetagamesEvent[]> {
  const url = typeof window === 'undefined'
    ? `${CALENDAR_PAGE_URL}?-.1-calendar&start=${start}&end=${end}&timezone=Europe%2FBudapest`
    : METAGAMES_RELAY_URL
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`Metagames request failed: ${response.status}`)
  return response.json() as Promise<MetagamesEvent[]>
}
