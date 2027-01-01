// Size of the preview images of social media (Facebook, Discord). Other ratios are cropped there
export const SOCIAL_IMAGE = { width: 1200, height: 630, type: 'image/jpeg' }

// Social variant of an image in public/. scripts/process-images.ts makes the file
export function socialImage(image: string): string {
  return image.replace(/\.[^./]+$/, '-social.jpg')
}
