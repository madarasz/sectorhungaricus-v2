import Link from 'next/link'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowRight } from '@fortawesome/free-solid-svg-icons'
import { NavigationTopic, SubpageContent } from '@/types/content'
import SubpageNav from './SubpageNav'
import SubpageRenderer from './SubpageRenderer'

interface GameLayoutProps {
  topic: NavigationTopic
  currentSubpage: SubpageContent
  locale: string
}

export default function GameLayout({ topic, currentSubpage, locale }: GameLayoutProps) {
  const currentHref = `/${locale}/${topic.slug}/${currentSubpage.data.slug}/`
  // A page that is hidden from the menu has no next page
  const currentIndex = topic.items.findIndex((item) => item.href === currentHref)
  const next = currentIndex >= 0 ? topic.items[currentIndex + 1] : undefined

  return (
    <div className="page-width grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[13.75rem_minmax(0,1fr)] gap-6 lg:gap-12 lg:pt-6 pb-14 lg:pb-20">
      <SubpageNav topic={topic} currentHref={currentHref} />
      <div className="max-w-5xl" data-testid="subpage-content">
        <SubpageRenderer subpage={currentSubpage} locale={locale} />
        {next && (
          <Link
            href={next.href}
            className="mt-12 flex items-center justify-between min-h-16 border-y-3 border-charcoal font-display text-xl hover:underline underline-offset-4"
            data-testid="next-subpage"
          >
            {next.title}
            <FontAwesomeIcon icon={faArrowRight} />
          </Link>
        )}
      </div>
    </div>
  )
}
