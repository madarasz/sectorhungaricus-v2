import { ContentBlock } from '@/types/content'

interface MapBlockProps {
  block: ContentBlock & { type: 'map_block' }
}

export default function MapBlock({ block }: MapBlockProps) {
  return (
    <iframe
      src={`https://www.google.com/maps/d/embed?mid=${block.map_id}&ehbc=211F1F&noprof=1`}
      title={block.title}
      className="w-full aspect-square md:aspect-video"
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      data-testid="map-block"
    />
  )
}
