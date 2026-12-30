// Relay for the event calendar of Metagames. Its answer has no CORS header, so a browser on our site cannot read it
// directly. The address on our site is /.netlify/functions/metagames-events (see src/lib/metagames.ts).

const CALENDAR_URL = 'https://www.metagames.hu/versenynaptar?-.1-calendar'
const DAYS_AHEAD = 180

async function handler(): Promise<Response> {
  const start = new Date()
  const end = new Date(start.getTime() + DAYS_AHEAD * 24 * 60 * 60 * 1000)
  const [from, to] = [start, end].map((date) => date.toISOString().slice(0, 10))

  try {
    const response = await fetch(`${CALENDAR_URL}&start=${from}&end=${to}&timezone=Europe%2FBudapest`, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`Metagames answered ${response.status}`)
    // Fails when the answer is not JSON, for example an error page
    const events = await response.json()
    return Response.json(events, {
      // All visitors share one answer for 5 minutes, so Metagames gets few requests
      headers: { 'Netlify-CDN-Cache-Control': 'public, durable, max-age=300, stale-while-revalidate=3600' },
    })
  } catch (error) {
    console.error(error)
    return Response.json({ error: 'Metagames is not available' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}

export default handler
