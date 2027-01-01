import { ContentBlock } from '@/types/content'
import TextBlock from './TextBlock'
import GalleryBlock from './GalleryBlock'
import MapBlock from './MapBlock'
import TournamentResultsBlock from './TournamentResultsBlock'
import ArtistBlock from './ArtistBlock'
import KillTeamChooser from './kill-team-chooser/KillTeamChooser'
import EventCalendarBlock from './event-calendar/EventCalendarBlock'
import NextEventsBlock from './event-calendar/NextEventsBlock'
import BannerBlock from './BannerBlock'
import LinkCardsBlock from './LinkCardsBlock'
import BcpPlayerTracker from './bcp-player-tracker/BcpPlayerTracker'

interface ContentBlockRendererProps {
  block: ContentBlock
  locale: string
}

export default function ContentBlockRenderer({ block, locale }: ContentBlockRendererProps) {
  switch (block.type) {
    case 'text_block':
      return <TextBlock block={block as ContentBlock & { type: 'text_block' }} />
    case 'gallery_block':
      return <GalleryBlock block={block as ContentBlock & { type: 'gallery_block' }} />
    case 'map_block':
      return <MapBlock block={block as ContentBlock & { type: 'map_block' }} />
    case 'tournament_results':
      return <TournamentResultsBlock block={block as ContentBlock & { type: 'tournament_results' }} />
    case 'artist_block':
      return <ArtistBlock block={block as ContentBlock & { type: 'artist_block' }} />
    case 'kill_team_chooser':
      return <KillTeamChooser block={block as ContentBlock & { type: 'kill_team_chooser' }} locale={locale} />
    case 'bcp_player_tracker':
      return <BcpPlayerTracker block={block as ContentBlock & { type: 'bcp_player_tracker' }} locale={locale} />
    case 'event_calendar':
      return <EventCalendarBlock block={block as ContentBlock & { type: 'event_calendar' }} locale={locale} />
    case 'next_events':
      return <NextEventsBlock block={block as ContentBlock & { type: 'next_events' }} locale={locale} />
    case 'banner_block':
      return <BannerBlock block={block as ContentBlock & { type: 'banner_block' }} />
    case 'link_cards':
      return <LinkCardsBlock block={block as ContentBlock & { type: 'link_cards' }} />
    default:
      return null
  }
}