import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { remark } from 'remark'
import html from 'remark-html'
import { ContentBlock, ImageArtist, KillTeam, KillTeamStoreBox, GameContent, NavigationTopic, SiteSettings, SubpageContent, TournamentContent } from '@/types/content'
import { generateImageVariants } from './imageVariants'
import { baseCenter, imageRatio } from './imageBase'
import { STORE_BOX_ATTRIBUTE } from './storeBoxes'
import { TrackerSnapshot, fetchTrackerSnapshot } from './bcp'
import { HighlightedEvent, dateOf } from './calendar'
import { getTournamentSeasons } from './tournamentResults'

const contentDirectory = path.join(process.cwd(), 'content')

async function processMarkdownString(content: string): Promise<string> {
  // Check if content is already HTML (contains HTML tags)
  if (content.includes('<') && content.includes('>')) {
    return content
  }
  
  const processedContent = await remark()
    .use(html)
    .process(content)
  return processedContent.toString()
}

// "{store-box-slug}" in CMS text shows the store box with its store links (see RichText)
const STORE_BOX_TOKEN = /\{([a-z0-9]+(?:-[a-z0-9]+)*)\}/g

function insertStoreBoxes(html: string, storeBoxes: Map<string, KillTeamStoreBox>, used: Record<string, KillTeamStoreBox>): string {
  return html.replace(STORE_BOX_TOKEN, (_, slug: string) => {
    const box = storeBoxes.get(slug)
    if (!box) throw new Error(`Content refers to unknown store box "{${slug}}"`)
    used[slug] = box
    return `<span ${STORE_BOX_ATTRIBUTE}="${slug}"></span>`
  })
}

// One BCP fetch per event and player list in a build, because all locales of a page use the same results
const trackerSnapshots = new Map<string, Promise<TrackerSnapshot>>()
function getTrackerSnapshot(eventId: string, userIds: string[]): Promise<TrackerSnapshot> {
  const key = `${eventId}:${userIds.join(',')}`
  let snapshot = trackerSnapshots.get(key)
  if (!snapshot) {
    snapshot = fetchTrackerSnapshot(eventId, userIds)
    trackerSnapshots.set(key, snapshot)
  }
  return snapshot
}

async function processContentBlocks(blocks: ContentBlock[], locale?: string): Promise<ContentBlock[]> {
  const processedBlocks = []
  const storeBoxes = await getStoreBoxes()
  
  for (const block of blocks) {
    const processedBlock = { ...block }
    const usedStoreBoxes: Record<string, KillTeamStoreBox> = {}
    
    if (block.content) {
      processedBlock.content = insertStoreBoxes(await processMarkdownString(block.content), storeBoxes, usedStoreBoxes)
    }
    if (Object.keys(usedStoreBoxes).length) {
      processedBlock.storeBoxes = usedStoreBoxes
    }
    
    // Load gallery data for gallery blocks
    if (block.type === 'gallery_block' && block.gallery) {
      const galleryData = await getMarkdownContent('galleries', block.gallery)
      if (galleryData) {
        processedBlock.galleryData = galleryData.data as {
          title: string
          description?: string
          product_photos?: boolean
          images?: Array<{
            src: string
            variants?: import('@/types/content').ImageVariants
            caption?: string
            alt: string
          }>
        }
        // Generate image variants for gallery images
        if (processedBlock.galleryData.images) {
          processedBlock.galleryData.images = processedBlock.galleryData.images.map(image => ({
            ...image,
            variants: generateImageVariants(image.src)
          }))
        }
      }
    }

    // Load artist data for artist blocks
    if (block.type === 'artist_block' && block.artist && locale) {
      const artistData = await getMarkdownContent('artists', block.artist)
      if (artistData) {
        const artistInfo = artistData.data as {
          name: string
          portfolio?: string
          does_commission: boolean
          gallery?: string
        }

        // Load the artist's gallery
        const galleryData = artistInfo.gallery ? await getMarkdownContent('galleries', artistInfo.gallery) : null
        let galleryDataResolved: {
          title: string
          description?: string
          images?: Array<{
            src: string
            variants?: import('@/types/content').ImageVariants
            caption?: string
            alt: string
          }>
        } | undefined

        if (galleryData) {
          galleryDataResolved = galleryData.data as typeof galleryDataResolved
          // Generate image variants for gallery images
          if (galleryDataResolved?.images) {
            galleryDataResolved.images = galleryDataResolved.images.map(image => ({
              ...image,
              variants: generateImageVariants(image.src)
            }))
          }
        }

        processedBlock.artistData = {
          ...artistInfo,
          commission_label: (await getSiteSettings(locale)).commission_label,
          galleryData: galleryDataResolved
        }
      }
    }

    // Results snapshot for the BCP player tracker. The page also loads the live results in the browser,
    // so a BCP failure at build time only removes the snapshot.
    if (block.type === 'bcp_player_tracker' && block.event_id && block.players) {
      try {
        processedBlock.trackerSnapshot = await getTrackerSnapshot(block.event_id, block.players.map((p) => p.bcp_user_id))
      } catch (error) {
        console.warn(`Could not load BCP results of event ${block.event_id}:`, error)
      }
    }

    // Load all kill teams for the team chooser block
    if (block.type === 'kill_team_chooser') {
      // Only reviewed teams are shown
      processedBlock.killTeams = (await getKillTeams(locale)).filter((team) => team.reviewed)
    }

    // Sizes of the banner images and artists of the community photos
    if (block.type === 'banner_block' && block.images && locale) {
      const artists = await getImageArtists()
      const { image_credit } = await getSiteSettings(locale)
      processedBlock.images = await Promise.all(block.images.map(async (item) => {
        const artist = resolveImageArtist(`Banner image "${item.image}"`, item.artist, artists)
        return {
          ...item,
          ratio: await imageRatio(item.image),
          credit: artist && { text: image_credit.replace('{artist}', artist.name), baseCenter: await baseCenter(item.image) },
        }
      }))
    }

    if (block.type === 'tournament_results') {
      processedBlock.seasons = getTournamentSeasons()
    }

    processedBlocks.push(processedBlock)
  }
  
  return processedBlocks
}

export async function getMarkdownContent(collection: string, slug: string, locale?: string): Promise<{
  slug: string;
  data: Record<string, unknown>;
  contentHtml: string;
} | null> {
  const fileName = locale ? `${slug}.${locale}.md` : `${slug}.md`
  const fullPath = path.join(contentDirectory, collection, fileName)
  
  if (!fs.existsSync(fullPath)) {
    return null
  }
  
  const fileContents = fs.readFileSync(fullPath, 'utf8')
  const { data, content } = matter(fileContents)
  
  const processedContent = await remark()
    .use(html)
    .process(content)
  const contentHtml = processedContent.toString()

  if ((collection === 'subpages' || collection === 'pages') && data.content_blocks) {
    data.content_blocks = await processContentBlocks(data.content_blocks as ContentBlock[], locale)
  }

  // Generate image variants for featured images in games
  if (collection === 'games' && data.featuredImage) {
    data.featuredImageVariants = generateImageVariants(data.featuredImage as string)
  }

  // Generate image variants for gallery images
  if (collection === 'galleries' && data.images) {
    data.images = (data.images as Array<{ src: string; caption?: string; alt: string }>).map((image) => ({
      ...image,
      variants: generateImageVariants(image.src)
    }))
  }

  // Ensure content_blocks are properly structured for serialization
  const result = {
    slug,
    data: {
      ...data,
      content_blocks: data.content_blocks ? JSON.parse(JSON.stringify(data.content_blocks)) : undefined
    },
    contentHtml,
  }
  
  return result
}

export function getAllSlugs(collection: string) {
  const collectionPath = path.join(contentDirectory, collection)
  
  if (!fs.existsSync(collectionPath)) {
    return []
  }
  
  const filenames = fs.readdirSync(collectionPath)
  
  // Extract unique slugs (remove .locale.md extensions)
  const slugs = Array.from(new Set(
    filenames
      .filter(name => name.endsWith('.md'))
      .map(name => {
        // Remove .en.md or .hu.md or just .md
        return name.replace(/\.(en|hu)\.md$/, '').replace(/\.md$/, '')
      })
  ))
  
  return slugs
}

export function getAllContent(collection: string, locale?: string): Promise<NonNullable<Awaited<ReturnType<typeof getMarkdownContent>>>[]> {
  const slugs = getAllSlugs(collection)
  
  return Promise.all(
    slugs.map(async (slug) => {
      const content = await getMarkdownContent(collection, slug, locale)
      return content
    })
  ).then(results => results.filter(Boolean) as NonNullable<Awaited<ReturnType<typeof getMarkdownContent>>>[])
}

export async function getGameWithSubpages(gameSlug: string, locale?: string) {
  // Get game data
  const game = await getMarkdownContent('games', gameSlug, locale)
  
  if (!game) {
    return { game: null, subpages: [] }
  }
  
  // Get subpages for this game and locale
  const allSubpages = await getAllContent('subpages', locale)
  const subpages = allSubpages
    .filter((subpage): subpage is NonNullable<typeof subpage> => 
      subpage !== null && 
      subpage.data && 
      'game' in subpage.data && 
      subpage.data.game === gameSlug
    )
    .sort((a, b) => {
      const orderA = 'order' in a.data ? (a.data.order as number) || 0 : 0
      const orderB = 'order' in b.data ? (b.data.order as number) || 0 : 0
      return orderA - orderB
    })
  
  return { game, subpages }
}

// Topics in the menu order, with the subpages that the menu shows, or with all subpages.
// A topic without such subpages has an empty list.
export async function getNavigationTopics(locale: string, { includeHidden = false } = {}): Promise<NavigationTopic[]> {
  const games = (await getAllContent('games', locale)) as unknown as GameContent[]
  return Promise.all(games
    .sort((a, b) => a.data.order - b.data.order)
    .map(async (game) => {
      const subpages = (await getGameWithSubpages(game.slug, locale)).subpages as unknown as SubpageContent[]
      return {
        slug: game.slug,
        title: game.data.title,
        items: subpages
          .filter((subpage) => includeHidden || !subpage.data['hide-from-menu'])
          .map(({ data }) => ({ title: data['menu-title'] || data.title, href: `/${locale}/${game.slug}/${data.slug}/` })),
      }
    }))
}

const SITE_SETTINGS_FIELDS = ['menu_label', 'commission_label', 'image_credit', 'footer_note', 'not_found_title', 'not_found_text', 'not_found_link'] as const

export async function getSiteSettings(locale: string): Promise<SiteSettings> {
  const data = (await getMarkdownContent('settings', 'site', locale))?.data as Partial<SiteSettings> | undefined
  const missing = SITE_SETTINGS_FIELDS.filter((field) => !data?.[field])
  if (missing.length) {
    throw new Error(`content/settings/site.${locale}.md must have ${missing.join(', ')}`)
  }
  return Object.fromEntries(SITE_SETTINGS_FIELDS.map((field) => [field, data![field]])) as unknown as SiteSettings
}

// Highlighted events (CMS) from the given date (YYYY-MM-DD) on, the first one first
export async function getHighlightedEvents(from: string): Promise<HighlightedEvent[]> {
  const events = (await getAllContent('tournaments')) as unknown as TournamentContent[]
  return events
    .map(({ slug, data }) => ({ slug, ...data, start: new Date(data.date).toISOString() }))
    .filter(({ start }) => dateOf(start) >= from)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map(({ slug, title, start, url, city, type }) => {
      if (!city || !type) throw new Error(`Highlighted event "${slug}" must have a city and a type`)
      return { slug, title, start, url, city, type }
    })
}

// Empty optional number fields from the CMS can be saved as an empty string
function optionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined
}

// Kill team fields that are stored only in the default locale file
const KILL_TEAM_SHARED_FIELDS = ['factions', 'operatives', 'operatives_min', 'operatives_max', 'boxes', 'box_type', 'store_boxes', 'tier', 'skill', 'style', 'legal_until', 'image', 'second_image', 'image_artist']
const KILL_TEAM_DEFAULT_LOCALE = 'en'

// Store boxes are separate entries that kill teams refer to by slug
async function getStoreBoxes(): Promise<Map<string, KillTeamStoreBox>> {
  const boxes = await getAllContent('storeboxes')
  return new Map(boxes.map(({ slug, data }) => {
    const box = data as unknown as KillTeamStoreBox
    return [slug, {
      slug,
      name: box.name,
      url: box.url || undefined,
      contrastphase_url: box.contrastphase_url || undefined,
      epicarium_url: box.epicarium_url || undefined,
    }]
  }))
}

function resolveStoreBoxes(teamSlug: string, slugs: unknown, storeBoxes: Map<string, KillTeamStoreBox>): KillTeamStoreBox[] | undefined {
  if (!Array.isArray(slugs) || !slugs.length) return undefined
  return slugs.map((slug) => {
    const box = storeBoxes.get(slug)
    if (!box) throw new Error(`Kill team "${teamSlug}" refers to unknown store box "${slug}"`)
    return box
  })
}

// Artists of photos are entries of the artists collection that the content refers to by slug
async function getImageArtists(): Promise<Map<string, ImageArtist>> {
  const artists = await getAllContent('artists')
  return new Map(artists.map(({ slug, data }) => {
    const artist = data as unknown as ImageArtist
    return [slug, { name: artist.name, portfolio: artist.portfolio || undefined }]
  }))
}

function resolveImageArtist(owner: string, slug: string | undefined, artists: Map<string, ImageArtist>): ImageArtist | undefined {
  if (!slug) return undefined
  const artist = artists.get(slug)
  if (!artist) throw new Error(`${owner} refers to unknown artist "${slug}"`)
  return artist
}

export async function getKillTeams(locale?: string): Promise<KillTeam[]> {
  const teams = await getAllContent('killteams', locale)
  const defaultTeams = locale && locale !== KILL_TEAM_DEFAULT_LOCALE
    ? await getAllContent('killteams', KILL_TEAM_DEFAULT_LOCALE)
    : teams
  const storeBoxes = await getStoreBoxes()
  const artists = await getImageArtists()

  return teams
    .map(({ slug, data, contentHtml }) => {
      // Only whether a team is reviewed reaches the page, not the reviewer's nickname
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { content_blocks, reviewed, ...rest } = data
      const defaultData = defaultTeams.find((t) => t.slug === slug)?.data ?? {}
      const shared = Object.fromEntries(KILL_TEAM_SHARED_FIELDS.map((field) => [field, defaultData[field]]))
      const team = { ...rest, ...shared } as unknown as Omit<KillTeam, 'slug' | 'store_boxes' | 'image_artist' | 'playstyleHtml' | 'imageVariants' | 'secondImageVariants'> & { store_boxes?: string[]; image_artist?: string }
      return {
        ...team,
        slug,
        tier: team.tier || undefined,
        reviewed: typeof reviewed === 'string' && reviewed.trim() !== '',
        operatives: optionalNumber(team.operatives),
        operatives_min: optionalNumber(team.operatives_min),
        operatives_max: optionalNumber(team.operatives_max),
        legal_until: optionalNumber(team.legal_until),
        boxes_note: team.boxes_note || undefined,
        store_boxes: resolveStoreBoxes(slug, team.store_boxes, storeBoxes),
        image: team.image || undefined,
        // Remote images have no generated size variants
        imageVariants: team.image && !/^https?:\/\//.test(team.image) ? generateImageVariants(team.image) : undefined,
        second_image: team.second_image || undefined,
        secondImageVariants: team.second_image && !/^https?:\/\//.test(team.second_image) ? generateImageVariants(team.second_image) : undefined,
        image_artist: resolveImageArtist(`Kill team "${slug}"`, team.image_artist, artists),
        playstyleHtml: contentHtml,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}
