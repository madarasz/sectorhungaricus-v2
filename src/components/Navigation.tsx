'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBars, faChevronDown, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useLocale, getLocalizedPath } from '@/contexts/LocaleContext'
import { DISCORD_INVITE_URL, KOFI_URL, SITE_NAME } from '@/lib/seo'
import { Locale } from '@/lib/locale-utils'
import { NavigationTopic } from '@/types/content'
import KofiWidget from './KofiWidget'

interface NavigationProps {
  calendarTitle: string
  aboutTitle: string
  supportTitle: string
  menuLabel: string
  topics: NavigationTopic[]
}

const LOCALES: Locale[] = ['hu', 'en']

// Paths can have a trailing slash or not
function isSamePath(a: string, b: string): boolean {
  return a.replace(/\/$/, '') === b.replace(/\/$/, '')
}

export default function Navigation({ calendarTitle, aboutTitle, supportTitle, menuLabel, topics }: NavigationProps) {
  const { locale, saveLocale } = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const headerRef = useRef<HTMLElement>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  // Topic that is open in the desktop menu or in the phone menu
  const [openTopic, setOpenTopic] = useState<string | null>(null)

  // The home page starts with a gold banner
  const isHome = isSamePath(pathname, `/${locale}`)
  const calendarHref = getLocalizedPath('/calendar', locale)
  const currentTopic = topics.find((topic) => pathname.startsWith(`/${locale}/${topic.slug}/`))?.slug ?? null
  const otherLocale = LOCALES.find((value) => value !== locale)!

  const closeAll = () => {
    setIsMenuOpen(false)
    setOpenTopic(null)
  }

  // A link to the current page does not change the path, so the links also close the menu
  useEffect(closeAll, [pathname])

  useEffect(() => {
    if (!isMenuOpen && !openTopic) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAll()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) closeAll()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [isMenuOpen, openTopic])

  // The phone menu covers the page, so the page behind it must not scroll.
  // It closes when the window becomes wide enough for the desktop menu.
  useEffect(() => {
    if (!isMenuOpen) return
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onChange = () => desktop.matches && closeAll()
    document.body.style.overflow = 'hidden'
    desktop.addEventListener('change', onChange)
    return () => {
      document.body.style.overflow = ''
      desktop.removeEventListener('change', onChange)
    }
  }, [isMenuOpen])

  const switchLocale = (newLocale: Locale) => {
    if (newLocale === locale) return
    saveLocale(newLocale)
    // Keep the query, for example the Kill Team chooser answers and selected team
    router.push(`${getLocalizedPath(pathname, newLocale)}${window.location.search}`)
  }

  const toggleMenu = () => {
    setOpenTopic(isMenuOpen ? null : currentTopic)
    setIsMenuOpen(!isMenuOpen)
  }

  const toggleTopic = (slug: string) => setOpenTopic(openTopic === slug ? null : slug)

  return (
    <header
      ref={headerRef}
      className={`sticky lg:relative top-0 z-20 ${isMenuOpen ? 'bg-charcoal text-cream' : isHome ? 'bg-gold' : 'bg-background'}`}
    >
      <div className="page-width flex items-center gap-3 lg:gap-8 h-[4.75rem] lg:h-24 font-semibold">
        <Link
          href={getLocalizedPath('/', locale)}
          onClick={closeAll}
          className="mr-auto flex items-center gap-2.5 lg:gap-3.5 min-h-11 font-display text-[1.125rem] lg:text-[1.375rem] whitespace-nowrap"
        >
          <Image
            src={isMenuOpen ? '/images/logo/logo-gold.svg' : '/images/logo/mark-charcoal.svg'}
            alt=""
            width={64}
            height={56}
            className="w-12 lg:w-16 h-auto"
            priority
            unoptimized
          />
          {SITE_NAME}
        </Link>

        <nav aria-label={menuLabel} className="hidden lg:flex items-center gap-7" data-testid="main-nav">
          <Link href={calendarHref} onClick={closeAll} className="nav-item" aria-current={isSamePath(pathname, calendarHref) ? 'page' : undefined}>
            {calendarTitle}
          </Link>

          {topics.map((topic) => (
            <div key={topic.slug} className="relative">
              <button
                type="button"
                onClick={() => toggleTopic(topic.slug)}
                className="nav-item cursor-pointer"
                aria-expanded={openTopic === topic.slug}
                aria-controls={`nav-topic-${topic.slug}`}
                aria-current={currentTopic === topic.slug ? 'true' : undefined}
              >
                {topic.title}
                <FontAwesomeIcon icon={faChevronDown} className="text-xs" />
              </button>
              <ul
                id={`nav-topic-${topic.slug}`}
                hidden={openTopic !== topic.slug}
                className="absolute top-full right-0 mt-2 w-60 py-2.5 bg-charcoal text-cream border border-charcoal-light"
              >
                {topic.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={closeAll}
                      className="menu-item px-5"
                      aria-current={isSamePath(pathname, item.href) ? 'page' : undefined}
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <KofiWidget buttonText={supportTitle} popoverDirection="down" className="nav-item" onOpen={closeAll} />
        </nav>

        <div className="hidden lg:flex gap-3.5" data-testid="desktop-language-switch">
          {LOCALES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => switchLocale(value)}
              className="nav-item cursor-pointer"
              aria-current={value === locale ? 'true' : undefined}
            >
              {value.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Phone and tablet: one button that opens the other language */}
        <button
          type="button"
          onClick={() => switchLocale(otherLocale)}
          className="lg:hidden min-w-11 min-h-11 cursor-pointer"
          data-testid="mobile-language-switch"
        >
          {otherLocale.toUpperCase()}
        </button>

        <button
          type="button"
          onClick={toggleMenu}
          aria-label={menuLabel}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          className={`lg:hidden w-11 h-11 flex items-center justify-center text-xl cursor-pointer ${isMenuOpen ? 'bg-cream text-charcoal' : 'bg-charcoal text-cream'}`}
          data-testid="mobile-menu-button"
        >
          <FontAwesomeIcon icon={isMenuOpen ? faXmark : faBars} />
        </button>
      </div>

      {isMenuOpen && (
        <nav
          id="mobile-menu"
          aria-label={menuLabel}
          className="lg:hidden fixed inset-x-0 top-[4.75rem] bottom-0 overflow-y-auto overscroll-contain bg-charcoal text-cream pb-8"
          data-testid="mobile-menu"
        >
          <ul className="page-width pt-2 divide-y-2 divide-charcoal-light">
            <li>
              <Link href={calendarHref} onClick={closeAll} className="flex items-center min-h-[4.25rem] font-display text-[1.75rem]">
                {calendarTitle}
              </Link>
            </li>
            {topics.map((topic) => (
              <li key={topic.slug}>
                <button
                  type="button"
                  onClick={() => toggleTopic(topic.slug)}
                  aria-expanded={openTopic === topic.slug}
                  aria-controls={`mobile-topic-${topic.slug}`}
                  className="flex items-center justify-between w-full min-h-[4.25rem] font-display text-[1.75rem] text-left cursor-pointer"
                >
                  {topic.title}
                  <FontAwesomeIcon icon={faChevronDown} className={`text-xl ${openTopic === topic.slug ? 'rotate-180' : ''}`} />
                </button>
                <ul id={`mobile-topic-${topic.slug}`} hidden={openTopic !== topic.slug} className="pb-3.5">
                  {topic.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeAll}
                        className="menu-item px-4 text-lg"
                        aria-current={isSamePath(pathname, item.href) ? 'page' : undefined}
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            <li>
              <a href={KOFI_URL} target="_blank" rel="noopener noreferrer" className="flex items-center min-h-[4.25rem] font-display text-[1.75rem]">
                {supportTitle}
              </a>
            </li>
          </ul>
          <div className="page-width mt-3 flex gap-6 font-semibold underline underline-offset-4">
            <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-11">Discord</a>
            <Link href={getLocalizedPath('/about', locale)} onClick={closeAll} className="inline-flex items-center min-h-11">{aboutTitle}</Link>
          </div>
        </nav>
      )}
    </header>
  )
}
