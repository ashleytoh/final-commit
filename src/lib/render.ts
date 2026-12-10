import type { Piece } from '../types'
export function properties(p: Piece) {
  return {
    x: p.x,
    y: p.y,
    width: p.width,
    height: p.height,
    offsetX: p.width / 2,
    offsetY: p.height / 2,
    rotation: p.rotation,
    opacity: p.opacity,
    shadowColor: p.shadow.color,
    shadowBlur: p.shadow.blur,
    shadowOpacity: p.shadow.opacity,
    shadowOffsetY: p.shadow.offsetY,
    perfectDrawEnabled: false,
  }
}
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image()
    im.onload = () => resolve(im)
    im.onerror = () =>
      reject(new Error('an image could not be decoded. try a JPEG or PNG.'))
    im.src = url
  })
}
export const toBlob = (
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(
              new Error(
                'your browser ran out of image memory. try standard quality.',
              ),
            ),
      mime,
      quality,
    ),
  )
