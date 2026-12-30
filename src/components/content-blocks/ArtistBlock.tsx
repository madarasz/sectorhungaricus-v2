import { ContentBlock } from '@/types/content'
import GalleryBlock from './GalleryBlock'

interface ArtistBlockProps {
  block: ContentBlock & { type: 'artist_block' }
}

export default function ArtistBlock({ block }: ArtistBlockProps) {
  if (!block.artistData) {
    return null
  }

  const { name, portfolio, does_commission, commission_label, gallery, galleryData } = block.artistData

  return (
    <section className="pt-5 border-t-3 border-charcoal" data-testid="artist-block">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-5">
        <h2 className="text-2xl md:text-3xl break-all" data-testid="artist-name">@{name}</h2>

        {does_commission && (
          <span className="text-sm font-semibold px-3 py-1 bg-gold" data-testid="artist-commission-badge">
            {commission_label}
          </span>
        )}

        {portfolio && (
          <a
            href={portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-11 md:ml-auto font-semibold underline underline-offset-4 hover:no-underline"
            data-testid="artist-portfolio-link"
          >
            {new URL(portfolio).hostname.replace(/^www\./, '')}
          </a>
        )}
      </div>

      <GalleryBlock images={galleryData?.images} galleryId={gallery} />
    </section>
  )
}
