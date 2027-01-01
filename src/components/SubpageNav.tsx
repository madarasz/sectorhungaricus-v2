import Link from 'next/link'
import { NavigationTopic } from '@/types/content'

interface SubpageNavProps {
  topic: NavigationTopic
  currentHref: string
}

// Side menu of the topic on desktop. Smaller screens have the same links in the main menu.
export default function SubpageNav({ topic, currentHref }: SubpageNavProps) {
  if (topic.items.length === 0) {
    return null
  }

  return (
    <nav aria-label={topic.title} className="hidden lg:block self-start" data-testid="subpage-nav">
      <ul>
        {topic.items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.href === currentHref ? 'page' : undefined}
              className="flex items-center min-h-12 px-4 font-medium hover:underline underline-offset-4 aria-[current]:bg-charcoal aria-[current]:text-cream aria-[current]:font-semibold"
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
