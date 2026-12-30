'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faRotateLeft } from '@fortawesome/free-solid-svg-icons'
import { ContentBlock, KillTeam, KillTeamStyle } from '@/types/content'
import { Answers, FACTION_TREE, SingleAnswerKey, TEAM_PARAM, answersFromSearch, buildSearch, matchesAnswers, subFactionsOf } from './filters'
import { getLegality } from './legality'
import { trackEvent } from '@/lib/analytics/track'
import FilterSheet from './FilterSheet'
import QuestionFilters, { Question } from './QuestionFilters'
import TeamCard from './TeamCard'
import TeamDetail, { scrollBehavior } from './TeamDetail'
import { StyleIcon } from './StyleIcons'

interface KillTeamChooserProps {
  block: ContentBlock & { type: 'kill_team_chooser' }
  locale: string
}

export default function KillTeamChooser({ block, locale }: KillTeamChooserProps) {
  const { labels } = block
  const teams = useMemo(() => block.killTeams ?? [], [block.killTeams])

  const [answers, setAnswers] = useState<Answers>({})
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [urlLoaded, setUrlLoaded] = useState(false)
  // Answers and details render only after mount, so server and client output stay the same
  const now = useMemo(() => new Date(), [])

  // Restore answers and selected team from the URL
  useEffect(() => {
    const search = window.location.search
    setAnswers(answersFromSearch(search))
    const team = new URLSearchParams(search).get(TEAM_PARAM)
    if (team && teams.some((t) => t.slug === team)) setSelectedSlug(team)
    setUrlLoaded(true)
  }, [teams])

  // Keep the URL in sync so filtered views can be shared
  useEffect(() => {
    if (!urlLoaded) return
    const url = `${window.location.pathname}${buildSearch(answers, selectedSlug)}`
    window.history.replaceState(window.history.state, '', url)
  }, [answers, selectedSlug, urlLoaded])

  const gridRef = useRef<HTMLDivElement>(null)
  // Card to go back to after the preview closes
  const returnSlug = useRef<string | null>(null)
  const closeDetail = useCallback(() => {
    returnSlug.current = selectedSlug
    setSelectedSlug(null)
  }, [selectedSlug])

  useEffect(() => {
    if (selectedSlug || !returnSlug.current) return
    const card = gridRef.current?.querySelector<HTMLElement>(`[data-team="${returnSlug.current}"]`)
    returnSlug.current = null
    card?.focus({ preventScroll: true })
    card?.scrollIntoView({ block: 'center', behavior: scrollBehavior() })
  }, [selectedSlug])

  if (!labels) return null

  // Faction tags without a CMS label are not shown
  const factionOption = (value: string) => labels.factions.find((f) => f.value === value)
  const mainFactions = Object.keys(FACTION_TREE).flatMap((main) => factionOption(main) ?? [])
  const subFactions = subFactionsOf(answers.faction ?? []).flatMap((sub) => factionOption(sub) ?? [])

  const questionColumns: Question[][] = [[
    { key: 'exp', label: labels.q_experience, options: [
      { value: 'new', label: labels.a_experience_new },
      { value: 'played', label: labels.a_experience_played },
      { value: 'pro', label: labels.a_experience_pro },
    ] },
    { key: 'faction', label: labels.q_faction, mains: mainFactions, subs: subFactions },
    { key: 'size', label: labels.q_size, options: [
      { value: 'few', label: labels.a_size_few },
      { value: 'many', label: labels.a_size_many },
      { value: 'horde', label: labels.a_size_horde },
    ] },
  ], [
    { key: 'style', label: labels.q_style, options: labels.styles.map((style) => ({ ...style, icon: <StyleIcon style={style.value} /> })) },
    { key: 'boxes', label: labels.q_boxes, checkbox: true, options: [
      { value: 'one', label: labels.a_boxes_one },
    ] },
    { key: 'legal', label: labels.q_legal, checkbox: true, options: [
      { value: 'declassified', label: labels.a_legal_declassified },
    ] },
  ]]

  const factionLabels = (values: string[]) =>
    labels.factions.filter((f) => values.includes(f.value)).map((f) => f.label)
  const factionNames = (values: string[]) => factionLabels(values).join(', ')

  const visibleTeams = teams.filter((team) => matchesAnswers(team, answers, now))
  // Non-classified teams go to the end of the list, after a separator
  const isDeclassified = (team: KillTeam) => getLegality(team.legal_until, now) === 'declassified'
  const classifiedTeams = visibleTeams.filter((team) => !isDeclassified(team))
  const declassifiedTeams = visibleTeams.filter(isDeclassified)
  const selectedTeam = teams.find((team) => team.slug === selectedSlug)
  const hasAnswers = Object.keys(answers).length > 0
  // Each selected faction counts as one answer
  const answerCount = Object.values(answers).reduce((count, value) => count + (Array.isArray(value) ? value.length : 1), 0)

  const resetAnswers = () => {
    setAnswers({})
    trackEvent('kt_filter_reset', {})
  }

  const toggleAnswer = (key: SingleAnswerKey, value: string) => {
    trackEvent('kt_filter_change', { filter: key, value, selected: answers[key] !== value })
    setAnswers((prev) => {
      const next = { ...prev }
      if (next[key] === value) {
        delete next[key]
      } else {
        ;(next as Record<string, string>)[key] = value
      }
      return next
    })
  }

  const toggleFaction = (main: string) => {
    trackEvent('kt_filter_change', { filter: 'faction', value: main, selected: !(answers.faction ?? []).includes(main) })
    setAnswers((prev) => {
      const next = { ...prev }
      const factions = prev.faction ?? []
      if (factions.includes(main)) {
        // Sub factions that no selected main faction has are deselected too
        next.faction = factions.filter((f) => f !== main)
        const validSubs = subFactionsOf(next.faction)
        next.sub = (prev.sub ?? []).filter((sub) => validSubs.includes(sub))
      } else {
        next.faction = [...factions, main]
      }
      if (!next.faction.length) delete next.faction
      if (!next.sub?.length) delete next.sub
      return next
    })
  }

  const toggleSub = (sub: string) => {
    trackEvent('kt_filter_change', { filter: 'sub', value: sub, selected: !(answers.sub ?? []).includes(sub) })
    setAnswers((prev) => {
      const subs = prev.sub ?? []
      const next: Answers = { ...prev, sub: subs.includes(sub) ? subs.filter((s) => s !== sub) : [...subs, sub] }
      if (!next.sub?.length) delete next.sub
      return next
    })
  }

  const toggleStyle = (style: KillTeamStyle) => {
    trackEvent('kt_filter_change', { filter: 'style', value: style, selected: !(answers.style ?? []).includes(style) })
    setAnswers((prev) => {
      const styles = prev.style ?? []
      const next: Answers = { ...prev, style: styles.includes(style) ? styles.filter((s) => s !== style) : [...styles, style] }
      if (!next.style?.length) delete next.style
      return next
    })
  }

  const resultCount = labels.result_count
    .replace('{shown}', String(visibleTeams.length))
    .replace('{total}', String(teams.length))

  const showResults = labels.show_results.replace('{shown}', String(visibleTeams.length))

  // Only opening a team is tracked, closing is not
  const selectTeam = (slug: string) => {
    if (slug !== selectedSlug) trackEvent('kt_team_select', { team: slug })
    setSelectedSlug((current) => (current === slug ? null : slug))
  }

  const renderCard = (team: KillTeam) => (
    <TeamCard
      key={team.slug}
      team={team}
      labels={labels}
      factionNames={factionNames}
      selected={team.slug === selectedSlug}
      onSelect={selectTeam}
    />
  )

  return (
    <div className="flex flex-col" data-testid="kt-chooser">
      <FilterSheet
        buttonLabel={labels.filters_button}
        closeLabel={labels.filters_close_label}
        resetLabel={labels.reset}
        showResultsLabel={showResults}
        activeCount={answerCount}
        onReset={resetAnswers}
      >
        <QuestionFilters columns={questionColumns} answers={answers} onAnswer={toggleAnswer} onFaction={toggleFaction} onSub={toggleSub} onStyle={toggleStyle} />
      </FilterSheet>

      {selectedTeam && (
        <TeamDetail team={selectedTeam} labels={labels} locale={locale} now={now} factionLabels={factionLabels} onClose={closeDetail} />
      )}

      <div className="flex items-center justify-between gap-4 min-h-11 mt-4 md:mt-6 mb-2" data-testid="kt-result-bar">
        <p className="font-semibold" aria-live="polite" data-testid="kt-result-count">{resultCount}</p>
        {hasAnswers && (
          <button
            type="button"
            onClick={resetAnswers}
            className="hidden md:inline-flex items-center gap-2 min-h-11 font-semibold underline underline-offset-4 hover:no-underline cursor-pointer"
            data-testid="kt-reset"
          >
            <FontAwesomeIcon icon={faRotateLeft} className="w-3.5 h-3.5" aria-hidden="true" />
            {labels.reset}
          </button>
        )}
      </div>

      {visibleTeams.length > 0 ? (
        <div ref={gridRef} className="grid grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] gap-2.5 md:gap-4.5" data-testid="kt-grid">
          {classifiedTeams.map(renderCard)}
          {declassifiedTeams.length > 0 && (
            <p className="col-span-full mt-6 pt-4 border-t-3 border-charcoal font-semibold" data-testid="kt-declassified-separator">
              {labels.declassified_separator}
            </p>
          )}
          {declassifiedTeams.map(renderCard)}
        </div>
      ) : (
        <p className="bg-white p-6 text-center" data-testid="kt-empty">
          {labels.empty_state}
        </p>
      )}
    </div>
  )
}
