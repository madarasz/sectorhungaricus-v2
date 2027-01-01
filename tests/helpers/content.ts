import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { dateOf, type HighlightedEvent } from '@/lib/calendar';
import type { BcpTrackerLabels, BcpTrackerPlayer, ContentBlock, ImageArtist, KillTeam, KillTeamChooserLabels, KillTeamStoreBox, KillTeamStyle, SiteSettings, TournamentResultsLabels, InvitationalWinner } from '@/types/content';

// Tests read the expected texts from the CMS content, so content and translation changes do not break them

export type Locale = 'en' | 'hu';

const CONTENT_DIR = path.join(process.cwd(), 'content');

export interface ContentFile {
  slug: string;
  data: Record<string, unknown>;
  body: string;
}

export function readContent(collection: string, slug: string, locale?: Locale): ContentFile {
  const fileName = locale ? `${slug}.${locale}.md` : `${slug}.md`;
  const { data, content } = matter(fs.readFileSync(path.join(CONTENT_DIR, collection, fileName), 'utf8'));
  return { slug, data, body: content };
}

export function readCollection(collection: string, locale?: Locale): ContentFile[] {
  const suffix = locale ? `.${locale}.md` : '.md';
  return fs
    .readdirSync(path.join(CONTENT_DIR, collection))
    .filter((file) => file.endsWith(suffix) && (locale || !/\.[a-z]{2}\.md$/.test(file)))
    .map((file) => readContent(collection, file.slice(0, -suffix.length), locale));
}

export function pageData(slug: string, locale: Locale): Record<string, string> {
  return readContent('pages', slug, locale).data as Record<string, string>;
}

export function subpageData(slug: string, locale: Locale): Record<string, unknown> {
  return readContent('subpages', slug, locale).data;
}

export function gameData(slug: string, locale: Locale): Record<string, string> {
  return readContent('games', slug, locale).data as Record<string, string>;
}

export function siteSettings(locale: Locale): SiteSettings {
  return readContent('settings', 'site', locale).data as unknown as SiteSettings;
}

// Topics of the main menu with their visible subpages (or all subpages, as in the footer), in the menu order
export function menuTopics(locale: Locale, { includeHidden = false } = {}): Array<{ slug: string; title: string; items: Array<{ title: string; href: string }> }> {
  const byOrder = (a: ContentFile, b: ContentFile) => (a.data.order as number) - (b.data.order as number);
  const subpages = readCollection('subpages', locale).filter(({ data }) => includeHidden || !data['hide-from-menu']).sort(byOrder);
  return readCollection('games', locale).sort(byOrder).map((game) => ({
    slug: game.slug,
    title: game.data.title as string,
    items: subpages
      .filter(({ data }) => data.game === game.slug)
      .map(({ data }) => ({ title: (data['menu-title'] || data.title) as string, href: `/${locale}/${game.slug}/${data.slug}/` })),
  }));
}

// Texts of the markdown headings at the given level
export function markdownHeadings(body: string, level: number): string[] {
  const pattern = new RegExp(`^#{${level}}\\s+(.+?)\\s*$`, 'gm');
  return [...body.matchAll(pattern)].map((match) => match[1]);
}

// Bold terms at the start of markdown list items
export function markdownListTerms(body: string): string[] {
  return [...body.matchAll(/^\s*[-*]\s+\*\*(.+?)\*\*/gm)].map((match) => match[1]);
}

// Absolute http(s) link targets in the markdown fields of the subpage content blocks
export function subpageExternalLinks(slug: string, locale: Locale): string[] {
  const blocks = (subpageData(slug, locale).content_blocks as Array<Record<string, unknown>>) ?? [];
  const texts = blocks.map((block) => block.content).filter((text): text is string => typeof text === 'string');
  return texts.flatMap((text) => [...text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((match) => match[1]));
}

// Store boxes that the markdown fields of the subpages refer to with "{store-box-slug}", with the subpage URL
export function subpageStoreBoxes(locale: Locale): Array<{ url: string; box: KillTeamStoreBox }> {
  const boxes = storeBoxes();
  return readCollection('subpages', locale).flatMap(({ data }) => {
    const blocks = (data.content_blocks as Array<Record<string, unknown>>) ?? [];
    const texts = blocks.map((block) => block.content).filter((text): text is string => typeof text === 'string');
    const slugs = texts.flatMap((text) => [...text.matchAll(/\{([a-z0-9]+(?:-[a-z0-9]+)*)\}/g)].map((match) => match[1]));
    return slugs.filter((slug) => boxes.has(slug)).map((slug) => ({ url: `/${locale}/${data.game}/${data.slug}/`, box: boxes.get(slug)! }));
  });
}

export function galleryImageCount(slug: string): number {
  const images = readContent('galleries', slug).data.images as unknown[] | undefined;
  return images?.length ?? 0;
}

// Tournaments on or after the given date, earliest first
// Block of the calendar page
export function calendarBlock(locale: Locale): ContentBlock {
  const blocks = pageContentBlocks('calendar', locale);
  return blocks.find(({ type }) => type === 'event_calendar')!;
}

export function pageContentBlocks(slug: string, locale: Locale): ContentBlock[] {
  return readContent('pages', slug, locale).data.content_blocks as ContentBlock[];
}

// Highlighted events (CMS) from the date (YYYY-MM-DD) on
export function highlightedEvents(from: string): HighlightedEvent[] {
  return readCollection('tournaments')
    .map(({ slug, data }) => ({ ...data, slug, start: new Date(data.date as string).toISOString() }) as unknown as HighlightedEvent)
    .filter(({ start }) => dateOf(start) >= from)
    .sort((a, b) => a.start.localeCompare(b.start));
}

// Replaces {name} placeholders of a CMS label
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, String(value)), template);
}

// --- Kill Team chooser ---

export function chooserLabels(locale: Locale): KillTeamChooserLabels {
  const blocks = subpageData('kill-team-choose-a-team', locale).content_blocks as Array<{ type: string; labels?: KillTeamChooserLabels }>;
  const labels = blocks.find((block) => block.type === 'kill_team_chooser')?.labels;
  if (!labels) throw new Error(`No kill_team_chooser labels in the ${locale} choose-a-team subpage`);
  return labels;
}

export function chooserStyle(locale: Locale, value: KillTeamStyle): { label: string; description: string } {
  const style = chooserLabels(locale).styles.find((s) => s.value === value);
  if (!style) throw new Error(`No ${value} style label in ${locale}`);
  return style;
}

// "Label: description" text of a style, as tooltips and descriptions show it
export function chooserStyleText(locale: Locale, value: KillTeamStyle): string {
  const { label, description } = chooserStyle(locale, value);
  return `${label}: ${description}`;
}

// Style labels of a team in the CMS label order, as the page shows them
export function chooserStyleLabels(locale: Locale, styles: KillTeamStyle[]): string[] {
  return chooserLabels(locale).styles.filter((s) => styles.includes(s.value)).map((s) => s.label);
}

export function chooserFactionLabel(locale: Locale, value: string): string {
  const faction = chooserLabels(locale).factions.find((f) => f.value === value);
  if (!faction) throw new Error(`No ${value} faction label in ${locale}`);
  return faction.label;
}

// Faction labels of a team in the CMS label order, as the page shows them
export function chooserFactionLabels(locale: Locale, factions: string[]): string[] {
  return chooserLabels(locale).factions.filter((f) => factions.includes(f.value)).map((f) => f.label);
}

// Kill team fields that are stored only in the default locale file, the same as in src/lib/markdown.ts
const KILL_TEAM_SHARED_FIELDS = ['factions', 'operatives', 'operatives_min', 'operatives_max', 'boxes', 'box_type', 'store_boxes', 'tier', 'skill', 'style', 'legal_until', 'image', 'second_image', 'image_artist'];
const KILL_TEAM_DEFAULT_LOCALE: Locale = 'en';

function optionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

// Store boxes are separate entries that kill teams refer to by slug, the same as in src/lib/markdown.ts
function storeBoxes(): Map<string, KillTeamStoreBox> {
  return new Map(readCollection('storeboxes').map(({ slug, data }) => [slug, { ...data, slug } as KillTeamStoreBox]));
}

function resolveStoreBoxes(slugs: unknown, boxes: Map<string, KillTeamStoreBox>): KillTeamStoreBox[] | undefined {
  if (!Array.isArray(slugs) || !slugs.length) return undefined;
  return slugs.map((slug) => {
    const box = boxes.get(slug);
    if (!box) throw new Error(`Unknown store box "${slug}"`);
    return box;
  });
}

// Artist of a community photo, by slug
export function imageArtist(slug: string): ImageArtist {
  return readContent('artists', slug).data as unknown as ImageArtist;
}

export type TestKillTeam = Pick<KillTeam, 'slug' | 'name' | 'factions' | 'boxes' | 'box_type' | 'skill' | 'style' | 'operatives' | 'operatives_min' | 'operatives_max' | 'legal_until' | 'boxes_note' | 'store_boxes' | 'image_artist'>;

// Reviewed teams, the same set that the chooser shows
export function killTeams(locale: Locale = KILL_TEAM_DEFAULT_LOCALE): TestKillTeam[] {
  const defaults = readCollection('killteams', KILL_TEAM_DEFAULT_LOCALE);
  const boxes = storeBoxes();
  return readCollection('killteams', locale)
    .filter(({ data }) => typeof data.reviewed === 'string' && data.reviewed.trim() !== '')
    .map(({ slug, data }) => {
      const defaultData = defaults.find((team) => team.slug === slug)?.data ?? {};
      const shared = Object.fromEntries(KILL_TEAM_SHARED_FIELDS.map((field) => [field, defaultData[field]]));
      const team = { ...data, ...shared } as Record<string, unknown>;
      return {
        slug,
        name: team.name as string,
        factions: (team.factions as string[]) ?? [],
        boxes: team.boxes as number,
        box_type: team.box_type as KillTeam['box_type'],
        skill: team.skill as KillTeam['skill'],
        style: (team.style as KillTeamStyle[]) ?? [],
        operatives: optionalNumber(team.operatives),
        operatives_min: optionalNumber(team.operatives_min),
        operatives_max: optionalNumber(team.operatives_max),
        legal_until: optionalNumber(team.legal_until),
        boxes_note: (team.boxes_note as string) || undefined,
        store_boxes: resolveStoreBoxes(team.store_boxes, boxes),
        image_artist: team.image_artist ? imageArtist(team.image_artist as string) : undefined,
      };
    });
}

export function killTeam(slug: string, locale: Locale = KILL_TEAM_DEFAULT_LOCALE): TestKillTeam {
  const team = killTeams(locale).find((t) => t.slug === slug);
  if (!team) throw new Error(`No reviewed kill team ${slug}`);
  return team;
}

// First reviewed team that matches, to keep the tests independent of which teams have which data
export function findKillTeam(description: string, predicate: (team: TestKillTeam) => boolean): TestKillTeam {
  const team = killTeams().find(predicate);
  if (!team) throw new Error(`No reviewed kill team: ${description}`);
  return team;
}

// Tournament results block of the results page
export function resultsBlock(locale: Locale): { winners: InvitationalWinner[]; results_labels: TournamentResultsLabels } {
  const blocks = subpageData('kill-team-tournament-results', locale).content_blocks as Array<{ type: string }>;
  const block = blocks.find(({ type }) => type === 'tournament_results');
  if (!block) throw new Error(`No tournament_results block in ${locale}`);
  return block as unknown as ReturnType<typeof resultsBlock>;
}

interface TestSeasonResult {
  id: string;
  min_tournaments: number;
  tournaments: Array<{ name: string }>;
  players: Array<{ tournaments: Array<{ name: string }> }>;
}

// ELO results of each season (newest first, all-time last), from scripts/results.json
export function tournamentSeasons(): Array<{
  id: string;
  minTournaments: number;
  eligiblePlayers: number;
  allPlayers: number;
  tournaments: Array<{ name: string; players: number }>;
}> {
  const file = path.join(process.cwd(), 'scripts', 'results.json');
  const { seasons } = JSON.parse(fs.readFileSync(file, 'utf8')) as { seasons: TestSeasonResult[] };
  return seasons.map(season => ({
    id: season.id,
    minTournaments: season.min_tournaments,
    allPlayers: season.players.length,
    eligiblePlayers: season.players.filter(player => player.tournaments.length >= season.min_tournaments).length,
    tournaments: season.tournaments.map(({ name }) => ({
      name,
      players: season.players.filter(player => player.tournaments.some(t => t.name === name)).length,
    })),
  }));
}

export interface TestBcpTracker {
  // URL path of the subpage, without the locale
  path: string;
  event_id: string;
  players: BcpTrackerPlayer[];
  labels: BcpTrackerLabels;
}

// First subpage with a BCP player tracker block
export function bcpTracker(locale: Locale): TestBcpTracker {
  for (const { data } of readCollection('subpages', locale)) {
    const blocks = (data.content_blocks ?? []) as Array<Record<string, unknown>>;
    const block = blocks.find((b) => b.type === 'bcp_player_tracker');
    if (block) {
      return {
        path: `/${data.game}/${data.slug}/`,
        event_id: block.event_id as string,
        players: block.players as BcpTrackerPlayer[],
        labels: block.tracker_labels as BcpTrackerLabels,
      };
    }
  }
  throw new Error('No subpage has a bcp_player_tracker block');
}

