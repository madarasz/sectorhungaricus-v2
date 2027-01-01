import path from 'path'
import sharp from 'sharp'

const file = (image: string) => path.join(process.cwd(), 'public', image)

// Width divided by height of an image in public/
export async function imageRatio(image: string): Promise<number> {
  const { width, height } = await sharp(file(image)).metadata()
  return Number((width / height).toFixed(3))
}

// Part of the height, from the bottom, where a cutout shows only the base of the model
const BASE_HEIGHT = 0.04

// Centre of the base of a cutout in public/, in % of the image width. Weapons and capes can make the image wider on one side.
export async function baseCenter(image: string): Promise<number> {
  const { data, info } = await sharp(file(image)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  let left = info.width
  let right = 0
  for (let i = Math.floor(info.height * (1 - BASE_HEIGHT)) * info.width; i < data.length; i++) {
    if (data[i] < 128) continue
    left = Math.min(left, i % info.width)
    right = Math.max(right, i % info.width)
  }
  return Math.round((left + right) / 2 / info.width * 100)
}
