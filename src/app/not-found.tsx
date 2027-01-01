import Link from 'next/link'
import { getSiteSettings } from '@/lib/markdown'
import { Locale, getLocalizedPath } from '@/lib/locale-utils'

// Netlify serves one 404.html for all paths, so it has both languages.
// The script of the root layout sets the language of <html> from the path, and CSS hides the other language.
const LANGUAGES: Array<{ locale: Locale; visibility: string }> = [
  { locale: 'hu', visibility: '[html[lang=en]_&]:hidden' },
  { locale: 'en', visibility: '[html:not([lang=en])_&]:hidden' },
]

export default async function NotFound() {
  const pages = await Promise.all(
    LANGUAGES.map(async (language) => ({ ...language, settings: await getSiteSettings(language.locale) }))
  )

  return (
    <main className="min-h-screen flex items-center">
      {pages.map(({ locale, visibility, settings }) => (
        <div key={locale} lang={locale} className={`page-width w-full py-12 ${visibility}`}>
          <h1 className="page-title">{settings.not_found_title}</h1>
          <p className="mt-5 text-lg">{settings.not_found_text}</p>
          <Link href={getLocalizedPath('/', locale)} className="banner-button mt-8 bg-charcoal text-cream">
            {settings.not_found_link}
          </Link>
        </div>
      ))}
    </main>
  )
}
