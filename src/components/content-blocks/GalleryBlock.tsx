'use client'

import { ContentBlock, ImageVariants } from '@/types/content'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight, faXmark } from '@fortawesome/free-solid-svg-icons'
import { getBestImageVariant } from '@/lib/imageVariants'
import { analyticsPage, trackEvent } from '@/lib/analytics/track'

interface GalleryImage {
  src: string
  variants?: ImageVariants
  caption?: string
  alt: string
}

interface GalleryBlockProps {
  block?: ContentBlock & { type: 'gallery_block' }
  images?: GalleryImage[]
  // Gallery slug for analytics, when the images do not come from the block
  galleryId?: string
  testIdPrefix?: string
}

interface ImageOverlayProps {
  images: GalleryImage[]
  currentIndex: number
  isOpen: boolean
  onClose: () => void
  onPrevious: () => void
  onNext: () => void
  testIdPrefix: string
}

const OVERLAY_BUTTON = 'w-12 h-12 flex items-center justify-center bg-charcoal text-cream text-xl cursor-pointer hover:bg-cream hover:text-charcoal pointer-events-auto'

function ImageOverlay({ images, currentIndex, isOpen, onClose, onPrevious, onNext, testIdPrefix }: ImageOverlayProps) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          onClose()
          break
        case 'ArrowLeft':
          onPrevious()
          break
        case 'ArrowRight':
          onNext()
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden' // Prevent background scrolling

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose, onPrevious, onNext])

  if (!isOpen || !images[currentIndex]) return null

  const currentImage = images[currentIndex]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Semi-transparent background overlay */}
      <div
        className="absolute inset-0 bg-black/90"
        onClick={onClose}
        data-testid={`${testIdPrefix}-overlay-background`}
      />

      {/* Close button */}
      <button
        onClick={onClose}
        className={`absolute top-4 right-4 z-20 ${OVERLAY_BUTTON}`}
        aria-label="Close gallery"
        data-testid={`${testIdPrefix}-close-button`}
      >
        <FontAwesomeIcon icon={faXmark} />
      </button>

      {/* Desktop navigation buttons - on sides */}
      {images.length > 1 && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onPrevious()
            }}
            className={`hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 ${OVERLAY_BUTTON}`}
            aria-label="Previous image"
            data-testid={`${testIdPrefix}-prev-button`}
          >
            <FontAwesomeIcon icon={faChevronLeft} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onNext()
            }}
            className={`hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 ${OVERLAY_BUTTON}`}
            aria-label="Next image"
            data-testid={`${testIdPrefix}-next-button`}
          >
            <FontAwesomeIcon icon={faChevronRight} />
          </button>
        </>
      )}

      {/* Main content container */}
      <div
        className="relative z-10 pointer-events-none flex flex-col items-center justify-center"
        style={{ width: 'calc(100vw - 2rem)', maxWidth: '90vw' }}
        data-testid={`${testIdPrefix}-image-container`}
      >
        {/* Image wrapper - fits image naturally without cropping */}
        <div className="flex items-center justify-center w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getBestImageVariant(currentImage.variants, 'original') || getBestImageVariant(currentImage.variants, 'desktop') || currentImage.src}
            alt={currentImage.alt}
            style={{
              maxWidth: 'calc(100vw - 2rem)',
              maxHeight: 'calc(100vh - 180px)',
              width: 'auto',
              height: 'auto',
            }}
            className="pointer-events-none"
            data-testid={`${testIdPrefix}-overlay-image`}
          />
        </div>

        {/* Mobile navigation buttons - below image */}
        {images.length > 1 && (
          <div className="flex md:hidden items-center justify-center gap-8 mt-4 pointer-events-auto">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onPrevious()
              }}
              className={OVERLAY_BUTTON}
              aria-label="Previous image"
              data-testid={`${testIdPrefix}-prev-button-mobile`}
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onNext()
              }}
              className={OVERLAY_BUTTON}
              aria-label="Next image"
              data-testid={`${testIdPrefix}-next-button-mobile`}
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </div>
        )}

        {/* Caption */}
        {currentImage.caption && (
          <div className="text-cream text-center font-semibold mt-4 px-4 py-2 flex-shrink-0" data-testid={`${testIdPrefix}-image-caption`}>
            {currentImage.caption}
          </div>
        )}

        {/* Image counter */}
        {images.length > 1 && (
          <div className="text-cream text-sm mt-2 pointer-events-auto" data-testid={`${testIdPrefix}-image-counter`}>
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>
    </div>
  )
}

export default function GalleryBlock({ block, images: imagesProp, galleryId, testIdPrefix = 'gallery' }: GalleryBlockProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null)

  // Use images from props if provided, otherwise from block
  const images = imagesProp || block?.galleryData?.images
  const productPhotos = !!block?.galleryData?.product_photos

  if (!images || images.length === 0) {
    return null
  }

  const openOverlay = (index: number) => {
    setSelectedImageIndex(index)
    trackEvent('gallery_open', { page: analyticsPage(), gallery: galleryId ?? block?.gallery, image_index: index })
  }

  const closeOverlay = () => {
    setSelectedImageIndex(null)
  }

  const goToPrevious = () => {
    if (selectedImageIndex !== null) {
      const newIndex = selectedImageIndex === 0 ? images.length - 1 : selectedImageIndex - 1
      setSelectedImageIndex(newIndex)
    }
  }

  const goToNext = () => {
    if (selectedImageIndex !== null) {
      const newIndex = selectedImageIndex === images.length - 1 ? 0 : selectedImageIndex + 1
      setSelectedImageIndex(newIndex)
    }
  }

  return (
    // The wrapper keeps the space between the blocks away from the overlay
    <div>
      <ul className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-4.5" data-testid={`${testIdPrefix}-container`}>
        {images.map((image, index) => (
          <li key={index}>
            <button
              type="button"
              className={`block w-full h-full text-left cursor-pointer ${productPhotos ? 'bg-white p-2 md:p-4.5' : ''}`}
              onClick={() => openOverlay(index)}
              data-testid={`${testIdPrefix}-thumbnail-${index}`}
            >
              <span className="relative block aspect-square overflow-hidden">
                {/* The mobile variant is cropped to 4:3, the desktop variant is not cropped */}
                <Image
                  src={getBestImageVariant(image.variants, productPhotos ? 'desktop' : 'mobile') || image.src}
                  alt={image.alt}
                  fill
                  className={productPhotos ? 'object-contain' : 'object-cover hover:scale-105 motion-safe:transition-transform duration-200'}
                  sizes="(max-width: 767px) 50vw, 340px"
                />
              </span>
              {productPhotos && image.caption && (
                <span className="block mt-3 text-[0.8125rem] md:text-[0.9375rem] leading-tight font-semibold">{image.caption}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <ImageOverlay
        images={images}
        currentIndex={selectedImageIndex ?? 0}
        isOpen={selectedImageIndex !== null}
        onClose={closeOverlay}
        onPrevious={goToPrevious}
        onNext={goToNext}
        testIdPrefix={testIdPrefix}
      />
    </div>
  )
}