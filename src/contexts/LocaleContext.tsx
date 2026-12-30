'use client'

import { createContext, useContext, ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Locale, getLocalizedPath, localePrefixOf } from '@/lib/locale-utils'

interface LocaleContextType {
  locale: Locale
  // Saves the language that the visitor selected, for the next visit of the root URL
  saveLocale: (locale: Locale) => void
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined)

interface LocaleProviderProps {
  children: ReactNode
  initialLocale: Locale
}

const ONE_YEAR = 60 * 60 * 24 * 365

// Netlify reads this cookie for the Language conditions in public/_redirects
function saveLocale(locale: Locale) {
  document.cookie = `nf_lang=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`
}

export function LocaleProvider({ children, initialLocale }: LocaleProviderProps) {
  // The URL always sets the language of the page
  const locale = localePrefixOf(usePathname()) ?? initialLocale

  return (
    <LocaleContext.Provider value={{ locale, saveLocale }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (context === undefined) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return context
}

// Re-export for convenience
export { getLocalizedPath }
