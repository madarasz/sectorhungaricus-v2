// Makes the site images of a Kill Team from community photos. See ../SKILL.md for the recipe format.
// Usage: npx tsx .claude/skills/community-photos/scripts/process-photos.ts <recipe.json>
import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

interface Photo {
  src: string
  // Mask file (white = model) that replaces the automatic mask
  mask?: string
  // Areas [left, top, right, bottom] (0 to 1) where the mask covers background, for example inside a ring
  holes?: [number, number, number, number][]
  // false: the background of the photo is not white or grey, so it cannot be the reference for the colours
  white_balance?: boolean
  // Corrections after the automatic adjustment, 1 = no change
  brightness?: number
  saturation?: number
}

interface Tile extends Photo {
  // Centre and width of the crop, relative to the photo (0 to 1)
  x: number
  y: number
  width: number
}

interface Recipe {
  slug: string
  leader?: Photo
  cutout?: boolean
  tiles?: Tile[]
  // Three tiles only: part of the montage height (0 to 1) that the merged lower row gets, 0.5 = equal rows
  lower_row?: number
}

interface Model {
  // RGBA, transparent background
  data: Buffer
  width: number
  height: number
}

// Brightness (0 to 255) that the darkest, middle and brightest parts of a model get.
// Measured on the Warhammer store photos, so that community and store photos look alike.
const TARGET = { black: 20, median: 84, white: 226 }
const MAX_GAIN = 1.7
const MAX_GAMMA = 1.6

// The team card shows a 6:5 area. The size variants of process-images.ts crop to 4:3, so the images are 4:3
// and only the middle 6:5 area has content.
const CANVAS = { width: 1200, height: 900 }
const VISIBLE_WIDTH = 1080

const CREAM = '#F4F1E9'
const CUTOUT_SIZE = 945
const CUTOUT_EDGE = 20
const CUTOUT_FACET = 8

const uploads = path.join(process.cwd(), 'public', 'uploads')
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const luminance = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const rawImage = ({ data, width, height }: Model) => sharp(data, { raw: { width, height, channels: 4 } })

function percentile(sorted: number[], part: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))]
}

async function loadModel(photo: Photo, workDir: string): Promise<Model> {
  const name = path.parse(photo.src).name
  const input = path.join(workDir, `${name}-input.png`)
  const maskFile = photo.mask ?? path.join(workDir, `${name}-mask.png`)

  // rotate() applies the orientation that phones write into the file
  await sharp(photo.src).rotate().resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).toColourspace('srgb').removeAlpha().png().toFile(input)
  if (!photo.mask) {
    execFileSync('swift', [path.join(__dirname, 'foreground-mask.swift'), input, maskFile], { stdio: 'inherit' })
  }

  const { data: rgb, info: { width, height } } = await sharp(input).raw().toBuffer({ resolveWithObject: true })
  // extractChannel() runs after blur(), so the channel is separate first
  const plainMask = await sharp(maskFile).resize(width, height, { fit: 'fill' }).removeAlpha().extractChannel(0).raw().toBuffer()
  const mask = await sharp(plainMask, { raw: { width, height, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer()
  const count = width * height

  // The colour of the background next to the model is the reference for white. Dark pixels are the table.
  const background: [number[], number[], number[]] = [[], [], []]
  for (let i = 0; i < count; i++) {
    const [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]
    if (plainMask[i] < 5 && luminance(r, g, b) > 120) [r, g, b].forEach((value, channel) => background[channel].push(value))
  }
  const hasReference = background[0].length > count * 0.05
  const reference = background.map((values) => percentile(values.sort((a, b) => a - b), 0.5))
  const referenceLuminance = hasReference ? luminance(reference[0], reference[1], reference[2]) : 255
  const balance = photo.white_balance !== false && hasReference ? reference.map((value) => referenceLuminance / value) : [1, 1, 1]
  if (photo.white_balance !== false && !hasReference) console.warn(`${photo.src}: no light background, so no white balance`)

  const data = Buffer.alloc(count * 4)
  const levels: number[] = []
  for (let i = 0; i < count; i++) {
    const [r, g, b] = balance.map((gain, channel) => Math.min(255, rgb[i * 3 + channel] * gain))
    // Cuts about one pixel from the edge, because it has the colour of the background
    let alpha = clamp((mask[i] / 255 - 0.55) / 0.4, 0, 1)

    const x = (i % width) / width
    const y = Math.floor(i / width) / height
    if (photo.holes?.some(([left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom)) {
      const colourful = Math.max(r, g, b) - Math.min(r, g, b)
      const likeBackground = clamp((luminance(r, g, b) / referenceLuminance - 0.72) / 0.16, 0, 1) * clamp((45 - colourful) / 20, 0, 1)
      alpha *= 1 - likeBackground
    }

    data.set([r, g, b, Math.round(alpha * 255)], i * 4)
    if (alpha > 0.9) levels.push(luminance(r, g, b))
  }
  if (!levels.length) throw new Error(`${photo.src}: no model found`)
  levels.sort((a, b) => a - b)

  // Levels (darkest and brightest part), then gamma (middle)
  const black = percentile(levels, 0.01)
  const white = percentile(levels, 0.99)
  const gain = Math.min(MAX_GAIN, (TARGET.white - TARGET.black) / (white - black))
  const level = (value: number) => clamp(TARGET.black + (value - black) * gain, 0, 255) / 255
  const gamma = clamp(Math.log(TARGET.median / 255) / Math.log(level(percentile(levels, 0.5))), 1 / MAX_GAMMA, MAX_GAMMA)
  console.log(`${path.basename(photo.src)}: white balance ${balance.map((value) => value.toFixed(2)).join('/')}, gain ${gain.toFixed(2)}, gamma ${gamma.toFixed(2)}`)

  for (let i = 0; i < count; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
    const before = luminance(r, g, b)
    const after = 255 * level(before) ** gamma * (photo.brightness ?? 1)
    // The same factor for all channels keeps the hue. The limit keeps the noise of dark areas low.
    const factor = Math.min(after / Math.max(before, 1), 3)
    const saturation = photo.saturation ?? 1
    ;[r, g, b].forEach((value, channel) => {
      data[i * 4 + channel] = clamp(Math.round((before + (value - before) * saturation) * factor), 0, 255)
    })
  }
  return { data, width, height }
}

// Part of the photo that has the model
function bounds({ data, width, height }: Model) {
  let [left, top, right, bottom] = [width, height, 0, 0]
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] < 128) continue
    const x = i % width
    const y = Math.floor(i / width)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1 }
}

const sharpened = (image: sharp.Sharp) => image.sharpen({ sigma: 0.8, m1: 0.4, m2: 1.5 })
const canvas = (background: string) => sharp({ create: { ...CANVAS, channels: 3, background } })

// The full model on white. The base is at the lower edge of the team card.
async function writeLeader(model: Model, file: string) {
  const image = await sharpened(rawImage(model).extract(bounds(model))
    .resize(Math.round(VISIBLE_WIDTH * 0.96), Math.round(CANVAS.height * 0.96), { fit: 'inside' }))
    .png().toBuffer({ resolveWithObject: true })
  await canvas('#FFFFFF')
    .composite([{ input: image.data, left: Math.round((CANVAS.width - image.info.width) / 2), top: CANVAS.height - image.info.height - 9 }])
    .jpeg({ quality: 92 }).toFile(file)
}

// Close-ups with the same thin frames as the store photos: 2x2, or with three tiles the last one fills the lower row
async function writeMontage(tiles: Tile[], models: Model[], lowerRow: number, file: string) {
  const margin = 6
  const gap = 20
  const columnWidth = (VISIBLE_WIDTH - 2 * margin - gap) / 2
  const rowsHeight = CANVAS.height - 2 * margin - gap
  const lowerHeight = Math.round(rowsHeight * lowerRow)
  const upperHeight = rowsHeight - lowerHeight
  const frame = (width: number, height: number, fill: string, stroke: string) =>
    Buffer.from(`<svg width="${width}" height="${height}"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2"/></svg>`)

  const images = await Promise.all(tiles.map(async (tile, index) => {
    const model = models[index]
    const width = tiles.length === 3 && index === 2 ? 2 * columnWidth + gap : columnWidth
    const height = index < 2 ? upperHeight : lowerHeight
    const cropWidth = Math.round(tile.width * model.width)
    const cropHeight = Math.round(cropWidth * height / width)
    const left = Math.round(tile.x * model.width - cropWidth / 2)
    const top = Math.round(tile.y * model.height - cropHeight / 2)
    // The crop can be larger than the photo: the rest is white
    const padding = { left: Math.max(0, -left), top: Math.max(0, -top), right: Math.max(0, left + cropWidth - model.width), bottom: Math.max(0, top + cropHeight - model.height) }
    const padded = await rawImage(model).extend({ ...padding, background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer()
    const crop = await sharpened(sharp(padded).extract({ left: left + padding.left, top: top + padding.top, width: cropWidth, height: cropHeight })
      .resize(width, height)).flatten({ background: '#FFFFFF' }).png().toBuffer()
    const input = await sharp(crop).composite([
      { input: frame(width, height, '#FFFFFF', '#FFFFFF'), blend: 'dest-in' },
      { input: frame(width, height, 'none', '#B5B5B5') },
    ]).png().toBuffer()
    return {
      input,
      left: (CANVAS.width - VISIBLE_WIDTH) / 2 + margin + (index % 2) * (columnWidth + gap),
      top: margin + (index < 2 ? 0 : upperHeight + gap),
    }
  }))
  await canvas('#FFFFFF').composite(images).jpeg({ quality: 92 }).toFile(file)
}

// Makes the area larger on all sides. (The dilate() of sharp makes white areas smaller.)
function grow(alpha: Buffer, width: number, height: number, radius: number): Buffer {
  const result = Buffer.alloc(width * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] < 100) continue
      for (let dy = -radius; dy <= radius; dy++) {
        if (y + dy < 0 || y + dy >= height) continue
        const dx = Math.floor(Math.sqrt(radius * radius - dy * dy))
        result.fill(255, (y + dy) * width + Math.max(0, x - dx), (y + dy) * width + Math.min(width, x + dx + 1))
      }
    }
  }
  return result
}

type Point = [number, number]

// Longest outline of the white area, along the pixel edges
function outline(mask: Buffer, width: number, height: number): Point[] {
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] > 127
  const next = new Map<number, number[]>()
  const key = (x: number, y: number) => y * (width + 1) + x
  const add = (from: number, to: number) => next.set(from, [...(next.get(from) ?? []), to])
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inside(x, y)) continue
      if (!inside(x, y - 1)) add(key(x, y), key(x + 1, y))
      if (!inside(x + 1, y)) add(key(x + 1, y), key(x + 1, y + 1))
      if (!inside(x, y + 1)) add(key(x + 1, y + 1), key(x, y + 1))
      if (!inside(x - 1, y)) add(key(x, y + 1), key(x, y))
    }
  }
  let longest: number[] = []
  for (const start of next.keys()) {
    const loop: number[] = []
    let point: number | undefined = start
    while (point !== undefined && next.get(point)?.length) {
      loop.push(point)
      point = next.get(point)!.pop()
    }
    if (loop.length > longest.length) longest = loop
  }
  return longest.map((value) => [value % (width + 1), Math.floor(value / (width + 1))])
}

// Douglas-Peucker: fewer points, at most the tolerance away from the line
function simplify(points: Point[], tolerance: number): Point[] {
  const [first, last] = [points[0], points[points.length - 1]]
  const length = Math.hypot(last[0] - first[0], last[1] - first[1])
  let [farthest, distance] = [0, 0]
  points.forEach(([x, y], index) => {
    const d = length
      ? Math.abs((last[0] - first[0]) * (first[1] - y) - (first[0] - x) * (last[1] - first[1])) / length
      : Math.hypot(x - first[0], y - first[1])
    if (d > distance) [farthest, distance] = [index, d]
  })
  if (distance <= tolerance) return [first, last]
  return [...simplify(points.slice(0, farthest + 1), tolerance).slice(0, -1), ...simplify(points.slice(farthest), tolerance)]
}

// Sticker for the home page: the model on cream paper with a straight-cut edge, transparent outside
async function writeCutout(model: Model, file: string) {
  const size = CUTOUT_SIZE - 2 * CUTOUT_EDGE
  const image = await sharpened(rawImage(model).extract(bounds(model)).resize(size, size, { fit: 'inside' }))
    .extend({ top: 40, bottom: 40, left: 40, right: 40, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png().toBuffer({ resolveWithObject: true })
  const { width, height } = image.info
  const alpha = await sharp(image.data).extractChannel(3).raw().toBuffer()
  const paper = grow(alpha, width, height, CUTOUT_EDGE)
  const loop = outline(paper, width, height)
  const points = simplify([...loop, loop[0]], CUTOUT_FACET).map((point) => point.join(',')).join(' ')
  const sticker = await sharp(Buffer.from(`<svg width="${width}" height="${height}"><polygon points="${points}" fill="${CREAM}"/></svg>`))
    .composite([{ input: image.data, blend: 'atop' }]).png().toBuffer()
  await sharp(sticker).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).webp({ quality: 88 }).toFile(file)
}

async function main() {
  const recipeFile = process.argv[2]
  if (!recipeFile) throw new Error('Usage: process-photos.ts <recipe.json>')
  const recipe = JSON.parse(fs.readFileSync(recipeFile, 'utf8')) as Recipe
  if (!/^[a-z0-9-]+$/.test(recipe.slug) || !fs.existsSync(path.join('content', 'killteams', `${recipe.slug}.en.md`))) {
    throw new Error(`Unknown team "${recipe.slug}". Run the script from the root of the repository.`)
  }
  if (recipe.tiles && ![3, 4].includes(recipe.tiles.length)) throw new Error('The montage must have 3 or 4 tiles')
  const lowerRow = recipe.lower_row ?? 0.5
  if (lowerRow !== 0.5 && recipe.tiles?.length !== 3) throw new Error('lower_row is only for a montage of 3 tiles')
  if (!(lowerRow >= 0.4 && lowerRow <= 0.7)) throw new Error('lower_row must be between 0.4 and 0.7')

  // Paths in the recipe are relative to the recipe. The masks go next to it, so you can check them.
  const recipeDir = path.dirname(path.resolve(recipeFile))
  const workDir = path.join(recipeDir, `${recipe.slug}-work`)
  fs.mkdirSync(workDir, { recursive: true })
  const load = (photo: Photo) => loadModel({
    ...photo,
    src: path.resolve(recipeDir, photo.src),
    mask: photo.mask && path.resolve(recipeDir, photo.mask),
  }, workDir)
  const output = (name: string) => {
    console.log(`→ public/uploads/${name}`)
    return path.join(uploads, name)
  }

  if (recipe.leader) {
    const leader = await load(recipe.leader)
    await writeLeader(leader, output(`killteam-${recipe.slug}-leader.jpg`))
    if (recipe.cutout) await writeCutout(leader, output(`cutout-${recipe.slug}.webp`))
  }
  if (recipe.tiles) {
    const models: Model[] = []
    for (const tile of recipe.tiles) models.push(await load(tile))
    await writeMontage(recipe.tiles, models, lowerRow, output(`killteam-${recipe.slug}-montage.jpg`))
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
