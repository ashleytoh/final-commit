import { loadImage } from './render'
export const wood = 'black-wood'
let texture: Promise<HTMLImageElement> | undefined
export function paperImage(background: string) {
  if (background !== wood) return Promise.resolve(undefined)
  texture ??= loadImage('./assets/black-wood.webp').catch((e) => {
    texture = undefined
    throw e
  })
  return texture
}
export function paperFill(background: string, image?: HTMLImageElement) {
  if (background === wood && image)
    return {
      fillPatternImage: image,
      fillPatternRepeat: 'repeat',
      fillPatternScale: { x: 1.6, y: 1.6 },
    }
  return { fill: background === wood ? '#19181b' : background }
}
