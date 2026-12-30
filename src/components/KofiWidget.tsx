'use client'

import { useState } from 'react'
import Image from 'next/image'
import { KOFI_URL } from '@/lib/seo'

interface KofiWidgetProps {
  buttonText: string
  popoverDirection: 'up' | 'down'
  className: string
  onOpen?: () => void
}

export default function KofiWidget({ buttonText, popoverDirection, className, onOpen }: KofiWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)

  const toggle = () => {
    if (!isOpen) onOpen?.()
    setIsOpen(!isOpen)
  }

  return (
    <span className="relative inline-flex">
      <button type="button" onClick={toggle} aria-expanded={isOpen} className={`cursor-pointer ${className}`}>
        {buttonText}
      </button>

      {/* A click outside the popover closes it */}
      {isOpen && <div className="fixed inset-0 z-[999998]" onClick={() => setIsOpen(false)} />}

      {isOpen && (
        <div
          className={`fixed inset-x-4 bottom-4 max-h-[calc(100dvh-2rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:max-h-none sm:w-[25rem] z-[999999] bg-charcoal text-cream border border-charcoal-light p-4 ${
            popoverDirection === 'down' ? 'sm:bottom-auto sm:top-full sm:right-0 sm:mt-2' : 'sm:bottom-full sm:left-0 sm:mb-2'
          }`}
        >
          <iframe
            src={`${KOFI_URL}/?hidefeed=true&widget=true&embed=true&preview=true`}
            className="w-full p-1 bg-white"
            height="570"
            title="sectorhungaricus"
          />
          <div className="text-center mt-4">
            <a href={KOFI_URL} className="text-sm mb-2 block underline hover:no-underline">{KOFI_URL}</a>
            <Image src="/images/kofi-qr.png" alt="Ko-fi QR Code" width={100} height={100} className="mx-auto" unoptimized />
          </div>
        </div>
      )}
    </span>
  )
}
