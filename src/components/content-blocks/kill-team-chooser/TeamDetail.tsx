'use client'

import { useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faBoxOpen, faHourglassHalf, faShieldHalved, faTrophy, faUsers, faXmark } from '@fortawesome/free-solid-svg-icons'
import { ImageArtist, KillTeam, KillTeamChooserLabels, KillTeamStoreBox } from '@/types/content'
import { StylePills } from './StyleIcons'
import TeamImage from './TeamImage'
import { BOX_TYPE_STYLES, SkillTag, boxTypeTexts } from './TeamCard'
import { operativesText } from './filters'
import { Legality, formatLegalUntil, getLegality } from './legality'
import StoreBoxLinks from '@/components/StoreBoxLinks'

interface TeamDetailProps {
  team: KillTeam
  labels: KillTeamChooserLabels
  factionLabels: (values: string[]) => string[]
  locale: string
  now: Date
  onClose: () => void
}

const LEGALITY_STYLES: Record<Legality, string> = {
  classified: '',
  rotates_soon: 'bg-gold px-3 py-2.5',
  declassified: 'bg-charcoal text-cream px-3 py-2.5',
}

export function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

// Artist of the team images, with a link to the portfolio if there is one
function ImageCredit({ artist: { name, portfolio }, label }: { artist: ImageArtist; label: string }) {
  const [before, after] = label.split('{artist}')
  return (
    <p className="px-3 pt-1 xl:pt-0 xl:pb-3 text-sm text-charcoal/75" data-testid="kt-detail-image-credit">
      {before}
      {portfolio ? (
        <a href={portfolio} target="_blank" rel="noopener noreferrer" className="inline-block py-3 -my-3 font-semibold text-charcoal underline underline-offset-4 hover:no-underline">{name}</a>
      ) : (
        <span className="font-semibold text-charcoal">{name}</span>
      )}
      {after}
    </p>
  )
}

// Preview of the selected team, between the questions and the card grid on all screens
export default function TeamDetail({ team, labels, factionLabels, locale, now, onClose }: TeamDetailProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)

  // The selected card can be far below the preview
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    panelRef.current?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })
  }, [team.slug])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const operatives = operativesText(team)
  const legality = getLegality(team.legal_until, now)
  const boxTypeNote = boxTypeTexts(team.box_type, labels)?.note
  const rows: { icon: typeof faUsers; label: string; value: string; note?: string; storeBoxes?: KillTeamStoreBox[] }[] = [
    ...(operatives ? [{ icon: faUsers, label: labels.operatives_label, value: operatives }] : []),
    { icon: faBoxOpen, label: labels.boxes_label, value: String(team.boxes), note: team.boxes_note, storeBoxes: team.store_boxes },
  ]

  return (
    <section
      ref={panelRef}
      aria-labelledby="kt-detail-title"
      className="relative mt-4 md:mt-6 scroll-mt-24 lg:scroll-mt-6 border-3 border-gold bg-white text-charcoal xl:grid xl:grid-cols-[2fr_3fr] xl:items-start"
      data-testid="kt-detail"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label={labels.close_label}
        className="absolute z-10 top-0 right-0 w-11 h-11 bg-charcoal text-cream flex items-center justify-center cursor-pointer hover:bg-charcoal-light focus-visible:-outline-offset-5"
        data-testid="kt-detail-close"
      >
        <FontAwesomeIcon icon={faXmark} className="w-5 h-5" aria-hidden="true" />
      </button>

      <div>
        <TeamImage
          team={team}
          context="mobile"
          sizes="(max-width: 1279px) 100vw, 420px"
          className="aspect-[6/5] max-w-md mx-auto w-full"
          catalogFrameClassName="-inset-[3%] bg-white [&>img]:object-contain"
          pair={{ className: 'grid-cols-2 xl:grid-cols-1 gap-3 p-3', sizes: '(max-width: 1279px) 50vw, 420px', catalogFrameClassName: '-inset-[3%] bg-white [&>img]:object-contain' }}
        >
          {team.skill !== 'normal' && (
            <span className="absolute left-0 bottom-0 flex">
              <SkillTag skill={team.skill} labels={labels} />
            </span>
          )}
        </TeamImage>
        {team.image_artist && <ImageCredit artist={team.image_artist} label={labels.image_credit} />}
      </div>

      <div className="p-4 md:p-8">
        <h2 id="kt-detail-title" className="text-2xl md:text-4xl leading-tight xl:pr-8" data-testid="kt-detail-name">
          {team.name}
        </h2>
        <ul className="flex flex-wrap mt-1.5 mb-4 text-charcoal/75" data-testid="kt-detail-factions">
          {factionLabels(team.factions).map((label) => (
            <li key={label} className="not-last:mr-1 not-last:after:content-[',']">{label}</li>
          ))}
        </ul>

        <StylePills key={team.slug} style={team.style} styles={labels.styles} label={labels.styles_label} />

        <div className="prose mt-4" dangerouslySetInnerHTML={{ __html: team.playstyleHtml }} />

        <dl className="grid grid-cols-[1.25rem_1fr_auto] gap-x-2.5 gap-y-3 items-center mt-6 pt-5 border-t-3 border-charcoal">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <FontAwesomeIcon icon={row.icon} className="w-4 h-4" aria-hidden="true" />
              <dt className="font-semibold">{row.label}</dt>
              <dd className="text-right">{row.value}</dd>
              {row.note && <dd className="col-start-2 col-span-2 text-sm text-charcoal/75 -mt-2">{row.note}</dd>}
              {row.storeBoxes && (
                <dd className="col-start-2 col-span-2 -mt-1">
                  <ul className="list-disc pl-4 text-sm space-y-3.5 xl:space-y-2" data-testid="kt-detail-store-boxes">
                    {row.storeBoxes.map((box) => (
                      <li key={box.slug}>
                        <StoreBoxLinks box={box} variant="detail" team={team.slug} />
                      </li>
                    ))}
                  </ul>
                </dd>
              )}
            </div>
          ))}
          {team.tier && (
            <>
              <FontAwesomeIcon icon={faTrophy} className="w-4 h-4" aria-hidden="true" />
              <dt className="font-semibold">{labels.tier_label}</dt>
              <dd className="text-right">
                <span className="inline-flex items-center justify-center w-8 h-8 bg-charcoal text-cream font-display text-lg" data-testid="kt-detail-tier">
                  {team.tier}
                </span>
              </dd>
            </>
          )}
        </dl>

        <div
          className={`mt-3 grid grid-cols-[1.25rem_1fr] gap-x-2.5 items-center font-semibold ${LEGALITY_STYLES[legality]}`}
          data-legality={legality}
          data-testid="kt-detail-legal"
        >
          <FontAwesomeIcon icon={legality === 'classified' ? faShieldHalved : legality === 'rotates_soon' ? faHourglassHalf : faBan} className="w-4 h-4" aria-hidden="true" />
          {legality === 'declassified' || team.legal_until === undefined ? (
            <span>{labels.not_legal_label}</span>
          ) : (
            <span>
              {formatLegalUntil(labels.legal_until_label, team.legal_until, locale)}
              {legality === 'rotates_soon' && <span className="block text-sm font-normal">{labels.rotates_soon_label}</span>}
            </span>
          )}
        </div>

        {team.box_type !== 'kill-team' && boxTypeNote && (
          <div className="mt-4 grid grid-cols-[1.25rem_1fr] gap-x-2.5 bg-cream p-3 text-sm" data-box-type={team.box_type} data-testid="kt-detail-box-type">
            <FontAwesomeIcon icon={BOX_TYPE_STYLES[team.box_type].icon} className="w-4 h-4 mt-0.5" aria-hidden="true" />
            <span>{boxTypeNote}</span>
          </div>
        )}
      </div>
    </section>
  )
}
