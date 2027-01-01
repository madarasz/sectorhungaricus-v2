import type { Metadata } from 'next'
import { Locale } from './locale-utils'
import { SOCIAL_IMAGE, socialImage } from './socialImage'

export const SITE_NAME = 'Sector Hungaricus'
export const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://sectorhungaricus.hu'
export const DISCORD_INVITE_URL = 'https://discord.gg/EWetSArjEC'
export const KOFI_URL = 'https://ko-fi.com/sectorhungaricus'

const DEFAULT_OG_IMAGE = '/images/logo/social.jpg'
const OG_LOCALE: Record<Locale, string> = { hu: 'hu_HU', en: 'en_US' }

// path: clean route without locale prefix, leading+trailing slash (e.g. '/', '/about/', '/kill-team/what-is-kill-team/')
function localizedUrl(locale: Locale, path: string): string {
  return `${BASE_URL}/${locale}${path}`
}

interface BuildPageMetadataArgs {
  locale: Locale
  path: string
  title: string
  // metaDescription of the page (CMS). The build fails without it, because the page would show the text of the root layout
  description?: string
  image?: string // original image under the site root, the page uses its social variant; defaults to the logo
}

export function buildPageMetadata({ locale, path, title, description, image }: BuildPageMetadataArgs): Metadata {
  const canonical = localizedUrl(locale, path)
  const ogImage = `${BASE_URL}${image ? socialImage(image) : DEFAULT_OG_IMAGE}`

  if (!description) {
    throw new Error(`The page ${canonical} must have a metaDescription`)
  }

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        'hu-HU': localizedUrl('hu', path),
        'en-US': localizedUrl('en', path),
        'x-default': localizedUrl('hu', path),
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      type: 'website',
      images: [{ url: ogImage, ...SOCIAL_IMAGE }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

// Final <title>: an explicit metaTitle wins; otherwise join the page parts with the brand name.
export function composeTitle(metaTitle: string | undefined, ...parts: (string | undefined)[]): string {
  if (metaTitle) return metaTitle
  return [...parts, SITE_NAME].filter(Boolean).join(' — ')
}
