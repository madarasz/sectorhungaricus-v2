import fs from 'fs';
import path from 'path';
import type { Page } from '@playwright/test';
import { BCP_API_URL, type BcpPairing } from '@/lib/bcp';

// Recorded BCP API answers, so tests do not depend on the live BCP service

export interface BcpFixture {
  event: { id: string; numberOfRounds: number; timeZone: string };
  // Pairings by round number
  rounds: Record<string, BcpPairing[]>;
}

export function bcpFixture(): BcpFixture {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tests', 'data', 'bcp-event.json'), 'utf8'));
}

// Serves the fixture for all BCP API requests of the page. A later call replaces the earlier answers.
export async function mockBcp(page: Page, fixture: BcpFixture) {
  await page.route(`${BCP_API_URL}/**`, (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/pairings')) {
      const round = url.searchParams.get('round') ?? '';
      return route.fulfill({ json: { active: fixture.rounds[round] ?? [], deleted: [] } });
    }
    return route.fulfill({ json: fixture.event });
  });
}

// BCP requests fail
export async function failBcp(page: Page) {
  await page.route(`${BCP_API_URL}/**`, (route) => route.abort());
}

// Match of a player in a round of the fixture, read directly from the pairing
export function fixtureMatch(fixture: BcpFixture, round: number, userId: string) {
  for (const pairing of fixture.rounds[String(round)] ?? []) {
    const own = pairing.player1?.user?.id === userId ? 1 : pairing.player2?.user?.id === userId ? 2 : 0;
    if (!own) continue;
    const opponent = own === 1 ? pairing.player2 : pairing.player1;
    const ownGame = own === 1 ? pairing.player1Game : pairing.player2Game;
    const opponentGame = own === 1 ? pairing.player2Game : pairing.player1Game;
    return {
      opponentName: `${opponent?.user?.firstName} ${opponent?.user?.lastName}`,
      opponentTeam: opponent?.faction,
      isDone: pairing.isDone,
      result: ownGame?.result,
      points: ownGame?.points,
      opponentPoints: opponentGame?.points,
    };
  }
  return undefined;
}
