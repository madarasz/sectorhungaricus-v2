// Teams are tournament legal until the yearly rotation (declassification) on 9 December of their legal_until year.
// The UI shows only the month of the rotation.
export const ROTATION_MONTH = 11 // December (0-based)
export const ROTATION_DAY = 9

export type Legality = 'classified' | 'rotates_soon' | 'declassified'

// First moment when the team is no longer legal
function rotationMoment(year: number): Date {
  return new Date(year, ROTATION_MONTH, ROTATION_DAY)
}

export function getLegality(legalUntil: number | undefined, now: Date): Legality {
  if (legalUntil === undefined || now >= rotationMoment(legalUntil)) return 'declassified'
  // Less than a year before the rotation
  if (now >= rotationMoment(legalUntil - 1)) return 'rotates_soon'
  return 'classified'
}

// Fills the {month} and {year} placeholders of the CMS label
export function formatLegalUntil(template: string, legalUntil: number, locale: string): string {
  const month = new Intl.DateTimeFormat(locale, { month: 'long' }).format(rotationMoment(legalUntil))
  return template.replace('{month}', month).replace('{year}', String(legalUntil))
}
