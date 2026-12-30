import Link from 'next/link'
import { generateImageVariants } from '@/lib/imageVariants'
import { ContentBlock } from '@/types/content'

interface LinkCardsBlockProps {
  block: ContentBlock & { type: 'link_cards' }
}

export default function LinkCardsBlock({ block }: LinkCardsBlockProps) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))] gap-x-10 lg:gap-x-14 gap-y-12" data-testid="link-cards">
      {block.cards?.map(({ image, title, text, link }) => {
        const { mobile, desktop } = generateImageVariants(image)
        return (
          <li key={link}>
            <Link href={link} className="group flex flex-col gap-4 lg:gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={desktop}
                srcSet={`${mobile} 800w, ${desktop} 1200w`}
                sizes="(min-width: 768px) 45vw, 100vw"
                alt=""
                loading="lazy"
                className="sticker-photo w-full aspect-4/3 object-cover"
              />
              <h2 className="text-[1.75rem] lg:text-4xl leading-tight group-hover:underline underline-offset-4">{title}</h2>
              <p className="max-w-[60ch] text-lg">{text}</p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
