'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { NavigationTopic } from '@/types/content'

interface SubpageNavProps {
  topic: NavigationTopic
  currentHref: string
}

// Side menu on desktop, a row that scrolls horizontally on phone and tablet
export default function SubpageNav({ topic, currentHref }: SubpageNavProps) {
  const listRef = useRef<HTMLUListElement>(null)

  // Show the current page in the middle of the row
  useEffect(() => {
    const list = listRef.current
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!list || !current) return
    const offset = current.getBoundingClientRect().left - list.getBoundingClientRect().left
    list.scrollLeft += offset - (list.clientWidth - current.offsetWidth) / 2
  }, [currentHref])

  if (topic.items.length === 0) {
    return null
  }

  return (
    <nav
      aria-label={topic.title}
      className="sticky top-[4.75rem] z-10 lg:static lg:self-start bg-background -mx-(--page-padding) lg:mx-0 border-b-3 lg:border-b-0 border-charcoal"
      data-testid="subpage-nav"
    >
      <ul ref={listRef} className="flex lg:flex-col overflow-x-auto px-(--page-padding) lg:px-0 [scrollbar-width:none]">
        {topic.items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={item.href === currentHref ? 'page' : undefined}
              className="flex items-center min-h-12 px-4 font-medium whitespace-nowrap lg:whitespace-normal hover:underline underline-offset-4 aria-[current]:bg-charcoal aria-[current]:text-cream aria-[current]:font-semibold"
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
