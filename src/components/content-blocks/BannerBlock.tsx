import Link from 'next/link'
import RichText from '@/components/RichText'
import { SITE_NAME } from '@/lib/seo'
import { BannerButton, ContentBlock } from '@/types/content'

interface BannerBlockProps {
  block: ContentBlock & { type: 'banner_block' }
}

const COLOURS = {
  gold: { section: 'bg-gold text-charcoal', button: 'bg-charcoal text-cream' },
  red: { section: 'bg-red text-cream', button: 'bg-cream text-charcoal' },
  charcoal: { section: 'bg-charcoal text-cream', button: 'bg-gold text-charcoal' },
}

function ButtonLink({ button: { label, link }, className }: { button: BannerButton; className: string }) {
  // Links to other websites open in a new tab
  return /^https?:/.test(link)
    ? <a href={link} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>
    : <Link href={link} className={className}>{label}</Link>
}

// With the logo, it is the top of a page (one per page). Without it, the images are in a row at the bottom.
export default function BannerBlock({ block }: BannerBlockProps) {
  const { colour, title, content, buttons = [], show_logo, images = [] } = block
  if (!colour || !title) throw new Error('A banner_block must have colour and title')
  const { section, button } = COLOURS[colour]

  const text = content && <RichText className="prose banner-text" html={content} storeBoxes={block.storeBoxes} />
  // The first button is the main one
  const links = buttons.length > 0 && (
    <div className="banner-buttons">
      {buttons.map((item, index) => (
        <ButtonLink key={item.link} button={item} className={index === 0 ? `banner-button sticker-edge ${button}` : 'banner-link'} />
      ))}
    </div>
  )
  // The images are decoration, the text and the buttons have the full information.
  // The width of each image follows its ratio, so that all images have the same height.
  // An image with an artist can have the focus, so that a tap or the keyboard also shows the name.
  const pictures = images.length > 0 && (
    <div className="banner-images">
      {images.map(({ image, ratio, credit }) => (
        <figure key={image} className="sticker-tilt" style={{ flexGrow: ratio }} tabIndex={credit && 0} data-testid="banner-image">
          <div className={credit && 'credited-image'}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" loading={show_logo ? 'eager' : 'lazy'} className="w-full" style={{ aspectRatio: ratio }} />
            {credit && <figcaption className="image-credit" style={{ left: `${credit.baseCenter}%` }}>{credit.text}</figcaption>}
          </div>
        </figure>
      ))}
    </div>
  )

  if (show_logo) {
    return (
      <section className={section} data-testid="banner">
        <div className="page-width banner-hero">
          <h1>{title}</h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="banner-logo"><img src="/images/logo/logo-cream.svg" alt={SITE_NAME} width={1334} height={1212} /></div>
          {text}
          {links}
          {pictures}
        </div>
      </section>
    )
  }

  return (
    <section className={`${section} flow-root overflow-clip pt-14 lg:pt-20 ${pictures ? '' : 'pb-14 lg:pb-20'}`} data-testid="banner">
      <div className="page-width">
        <div className="flex flex-wrap items-end justify-between gap-7">
          <div className="max-w-3xl">
            <h2 className="mb-4 text-[clamp(2.5rem,5vw,4.5rem)] leading-none">{title}</h2>
            {text}
          </div>
          {links}
        </div>
        {pictures}
      </div>
    </section>
  )
}
