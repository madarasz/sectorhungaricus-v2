import { ReactNode } from 'react'

interface CardTooltipProps {
  label: string
  children?: ReactNode
  testId?: string
}

// Shown while the mouse is over the closest "group/tip" parent.
// Spans the width of the nearest positioned parent, so the tooltip is not cut off by the card
export default function CardTooltip({ label, children, testId }: CardTooltipProps) {
  return (
    <span className="pointer-events-none absolute inset-x-2 bottom-full z-10 mb-1 hidden group-hover/tip:block bg-charcoal text-cream px-2.5 py-1.5 text-xs font-normal text-left" aria-hidden="true" data-testid={testId}>
      {children ? (
        <>
          <span className="font-semibold">{label}:</span> {children}
        </>
      ) : (
        <span className="font-semibold">{label}</span>
      )}
    </span>
  )
}
