import type { TrackerSnapshot } from '@/lib/bcp'

export interface ImageVariants {
  original?: string
  thumb?: string
  mobile?: string
  desktop?: string
}

export interface GameContent {
  slug: string
  data: {
    title: string
    order: number
    featuredImage?: string
    featuredImageVariants?: ImageVariants
    gallery?: string
  }
  contentHtml: string
}

// Topic of the main menu with its subpages
export interface NavigationTopic {
  slug: string
  title: string
  items: Array<{ title: string; href: string }>
}

// Texts that all pages show
export interface SiteSettings {
  menu_label: string
  commission_label: string
  // Use {artist}
  image_credit: string
  footer_note: string
  not_found_title: string
  not_found_text: string
  not_found_link: string
}

export interface TournamentContent {
  slug: string
  data: {
    title: string
    date: string
    url: string
    // Events before 2027 have no city and type
    city?: string
    type?: CalendarEventTypeId
  }
  contentHtml: string
}

export type CalendarEventTypeId = 'tournament' | 'league' | 'beginner' | 'club-day'

export interface CalendarEventType {
  id: CalendarEventTypeId
  label: string
  // An event has this type if its title contains one of the words. The first match in the list wins.
  words: string[]
  colour: 'gold' | 'charcoal' | 'red'
  // The page also shows the name of the event
  show_name: boolean
  // Text about the event type, for the next event
  note?: string
}

export type BookingSource = 'bcp' | 'metagames'

export interface CalendarVenue {
  name: string
  // Text in the location of the calendar event
  location_words: string
  // Website that has the reservation pages of the venue
  booking_source?: BookingSource
  // Text that the reservation page has in its title
  booking_search?: string
}

// Endings of the large day number for the ordinal plural rules of a language. English: 1st, 2nd, 3rd, 4th
export interface DaySuffixes {
  one: string
  two: string
  few: string
  other: string
}

export interface EventCalendarLabels {
  day_suffixes: DaySuffixes
  // Texts above and below the large day number. Can use {month}, {weekday} and {time}
  date_above?: string
  date_below: string
  // Can use {type}
  next_today: string
  next_tomorrow: string
  next_later: string
  // Use {time}
  open_until: string
  no_events: string
  reserve: string
  booking_later: string
  ask_discord: string
  dates_title: string
  view_list: string
  view_month: string
  show_more: string
  previous_month: string
  next_month: string
  highlights_title: string
  // City name for addresses in Budapest. Use {city} and {district}
  district: string
}

export interface BannerButton {
  label: string
  link: string
}

// Person who painted the miniatures of a photo
export interface ImageArtist {
  name: string
  portfolio?: string
}

export interface BannerImage {
  image: string
  // Slug in content/artists/. Missing for store photos
  artist?: string
  // Width divided by height, added at build time
  ratio?: number
  // Text with the name of the artist, and position of the base of the model (% of the image width), added at build time
  credit?: { text: string; baseCenter: number }
}

export interface LinkCard {
  image: string
  title: string
  text: string
  link: string
  link_label: string
}

export interface GalleryContent {
  slug: string
  data: {
    title: string
    description?: string
    images?: Array<{
      src: string
      variants?: ImageVariants
      caption?: string
      alt: string
    }>
  }
  contentHtml: string
}

export interface PageContent {
  slug: string
  data: {
    title: string
    metaTitle?: string
    metaDescription?: string
    content_blocks?: ContentBlock[]
  }
  contentHtml: string
}

export interface ArtistContent {
  slug: string
  data: {
    name: string
    portfolio?: string
    does_commission: boolean
    gallery?: string
  }
  contentHtml: string
}

export interface InvitationalWinner {
  season: string
  name: string
}

export interface TournamentResultsLabels {
  winners_title: string
  season: string
  all_time: string
  list: string
  list_top: string
  list_all: string
  // Use {min}
  include_all: string
  col_position: string
  col_player: string
  col_elo: string
  col_record: string
  col_tournaments: string
  // Use {shown} and {total}
  player_count: string
  tournaments_title: string
  // Use {count}
  tournament_players: string
  teams_title: string
}

export interface TournamentSeason {
  id: string
  allTime: boolean
  // Players with fewer tournaments are not in the ranking by default
  minTournaments: number
  // Highest ELO first
  players: { id: string; name: string; elo: number; wins: number; draws: number; losses: number; tournaments: number }[]
  tournaments: { name: string; bcp_id: string; players: number }[]
  teams: { name: string; count: number }[]
}

export interface ContentBlock {
  type: 'text_block' | 'gallery_block' | 'map_block' | 'tournament_results' | 'artist_block' | 'kill_team_chooser' | 'bcp_player_tracker' | 'event_calendar' | 'next_events' | 'banner_block' | 'link_cards'
  content?: string
  style?: 'normal' | 'intro' | 'highlight' | 'columns' | 'small-print'
  block_title?: string
  hide_title?: boolean
  // Store boxes that the text fields refer to, by slug
  storeBoxes?: Record<string, KillTeamStoreBox>
  gallery?: string
  galleryData?: {
    title: string
    description?: string
    // White background photos, shown uncropped on a white card
    product_photos?: boolean
    images?: Array<{
      src: string
      variants?: ImageVariants
      caption?: string
      alt: string
    }>
  }
  // Map, banner and next events
  title?: string
  // Google My Maps
  map_id?: string
  artist?: string
  artistData?: {
    name: string
    portfolio?: string
    does_commission: boolean
    gallery?: string
    // Badge text of the artists who do commissions
    commission_label: string
    galleryData?: {
      title: string
      description?: string
      images?: Array<{
        src: string
        variants?: ImageVariants
        caption?: string
        alt: string
      }>
    }
  }
  labels?: KillTeamChooserLabels
  killTeams?: KillTeam[]
  // Tournament results
  winners?: InvitationalWinner[]
  results_labels?: TournamentResultsLabels
  seasons?: TournamentSeason[]
  // BCP player tracker
  event_id?: string
  players?: BcpTrackerPlayer[]
  tracker_labels?: BcpTrackerLabels
  // Results fetched at build time. Missing when BCP was not available.
  trackerSnapshot?: TrackerSnapshot
  // Event calendar
  calendar_id?: string
  // Only calendar events with this text in the title are shown
  title_words?: string
  event_types?: CalendarEventType[]
  venues?: CalendarVenue[]
  calendar_labels?: EventCalendarLabels
  // Next events
  link_label?: string
  count?: number
  // Banner
  colour?: 'gold' | 'red' | 'charcoal'
  buttons?: BannerButton[]
  show_logo?: boolean
  images?: BannerImage[]
  // Link cards
  cards?: LinkCard[]
}

export interface BcpTrackerPlayer {
  // BCP user ID (stable across events)
  bcp_user_id: string
  name: string
  // Kill team the player plays at the event
  team: string
}

export interface BcpTrackerLabels {
  // Use {day} and {round}
  round_label: string
  refresh: string
  refreshing: string
  // Use {time}
  last_updated: string
  win: string
  draw: string
  loss: string
  in_progress: string
  no_match: string
  no_rounds: string
  error: string
  event_link: string
}

export type KillTeamStyle = 'melee' | 'shooting' | 'combo' | 'mobile' | 'slow' | 'fragile' | 'tough' | 'high-damage' | 'control'
export type KillTeamTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'E'
export type KillTeamBoxType = 'kill-team' | 'wh40k' | 'discontinued'
export type KillTeamSkill = 'beginner-friendly' | 'normal' | 'pro-only'

export interface KillTeamStoreBox {
  // File name in content/storeboxes/
  slug: string
  name: string
  url?: string
  contrastphase_url?: string
  epicarium_url?: string
}

export interface KillTeam {
  slug: string
  name: string
  factions: string[]
  operatives?: number
  operatives_min?: number
  operatives_max?: number
  boxes: number
  boxes_note?: string
  box_type: KillTeamBoxType
  store_boxes?: KillTeamStoreBox[]
  tier?: KillTeamTier
  reviewed: boolean
  skill: KillTeamSkill
  style: KillTeamStyle[]
  legal_until?: number
  image?: string
  imageVariants?: ImageVariants
  second_image?: string
  secondImageVariants?: ImageVariants
  // Artist of both images. Missing for store photos
  image_artist?: ImageArtist
  playstyleHtml: string
}

export interface KillTeamFactionOption {
  value: string
  label: string
}

export interface KillTeamStyleOption {
  value: KillTeamStyle
  label: string
  description: string
}

export interface KillTeamChooserLabels {
  q_experience: string
  a_experience_new: string
  a_experience_played: string
  a_experience_pro: string
  q_style: string
  q_size: string
  a_size_few: string
  a_size_many: string
  a_size_horde: string
  q_boxes: string
  a_boxes_one: string
  q_legal: string
  a_legal_declassified: string
  q_faction: string
  factions: KillTeamFactionOption[]
  result_count: string
  reset: string
  filters_button: string
  filters_close_label: string
  show_results: string
  empty_state: string
  declassified_separator: string
  beginner_tag: string
  pro_tag: string
  operatives_label: string
  boxes_label: string
  wh40k_badge: string
  wh40k_note: string
  discontinued_badge: string
  discontinued_note: string
  styles_label: string
  styles: KillTeamStyleOption[]
  tier_label: string
  legal_until_label: string
  rotates_soon_label: string
  not_legal_label: string
  // Use {artist}
  image_credit: string
  close_label: string
}

export interface SubpageContent {
  slug: string
  data: {
    title: string
    // Shorter title in the subpage menu
    'menu-title'?: string
    'hide-title': boolean
    // Hidden from the subpage menu, still available by URL
    'hide-from-menu'?: boolean
    slug: string
    order: number
    game: string
    metaTitle?: string
    metaDescription?: string
    content_blocks: ContentBlock[]
  }
  contentHtml: string
}