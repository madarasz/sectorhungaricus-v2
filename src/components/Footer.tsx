import Image from 'next/image'
import Link from 'next/link'
import { ReactNode } from 'react'
import KofiWidget from '@/components/KofiWidget'
import { Locale, getLocalizedPath } from '@/lib/locale-utils'
import { DISCORD_INVITE_URL, SITE_NAME } from '@/lib/seo'
import { NavigationTopic } from '@/types/content'

interface FooterProps {
  locale: Locale
  calendarTitle: string
  aboutTitle: string
  supportTitle: string
  note: string
  // With all subpages, also the ones that the menu does not show
  topics: NavigationTopic[]
}

function FooterColumn({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <nav aria-labelledby={`footer-${id}`} className="hidden md:block" data-testid="footer-column">
      <h2 id={`footer-${id}`} className="mb-2 text-lg text-gold">{title}</h2>
      <ul>{children}</ul>
    </nav>
  )
}

// A phone shows only the logo and the note, because the phone menu has the links
export default function Footer({ locale, calendarTitle, aboutTitle, supportTitle, note, topics }: FooterProps) {
  return (
    <footer className="bg-charcoal text-cream pt-11 pb-8 lg:pt-14">
      <div className="page-width grid md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-6 lg:gap-x-12 gap-y-9">
        <Image src="/images/logo/logo-gold.svg" alt="" width={84} height={74} className="md:col-span-full lg:col-span-1 w-21 h-auto justify-self-center md:justify-self-start" unoptimized />
        {topics.map((topic) => (
          <FooterColumn key={topic.slug} id={topic.slug} title={topic.title}>
            {topic.items.map(({ title, href }) => (
              <li key={href}><Link href={href} className="footer-link">{title}</Link></li>
            ))}
          </FooterColumn>
        ))}
        <FooterColumn id="site" title={SITE_NAME}>
          <li><Link href={getLocalizedPath('/calendar', locale)} className="footer-link">{calendarTitle}</Link></li>
          <li><Link href={getLocalizedPath('/about', locale)} className="footer-link">{aboutTitle}</Link></li>
          <li><KofiWidget buttonText={supportTitle} popoverDirection="up" className="footer-link" /></li>
          <li><a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer" className="footer-link">Discord</a></li>
        </FooterColumn>
      </div>
      <p className="page-width mt-5 md:mt-10 lg:mt-12 text-center text-balance italic text-[0.9375rem] text-cream/80">{note}</p>
    </footer>
  )
}
