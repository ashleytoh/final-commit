import Konva from 'konva'
import { paperFill, paperImage } from './paper'
import { imageUrl } from './drafts'
import { loadImage, properties, toBlob } from './render'
import { sizes, type Composition } from '../types'

export async function renderKeepsake(
  doc: Composition,
  edge: 2000 | 3600,
  format: 'png' | 'jpeg',
  signal?: AbortSignal,
) {
  const [w, h] = sizes[doc.ratio],
    factor = edge / Math.max(w, h)
  // A detached scene scales directly into output pixels without allocating a
  // device-pixel-ratio stage or editor hit-testing surfaces on mobile.
  const scene = new Konva.Group({
    scaleX: factor,
    scaleY: factor,
    listening: false,
  })
  let canvas: HTMLCanvasElement | undefined
  const images = new Map<string, HTMLImageElement>()
  try {
    scene.add(
      new Konva.Rect({
        width: w,
        height: h,
        ...paperFill(doc.background, await paperImage(doc.background)),
      }),
    )
    for (const p of doc.pieces) {
      signal?.throwIfAborted()
      let image = images.get(p.source)
      if (!image) {
        image = await loadImage(imageUrl(p.source))
        images.set(p.source, image)
      }
      scene.add(new Konva.Image({ ...properties(p), image, listening: false }))
    }
    signal?.throwIfAborted()
    canvas = scene.toCanvas({
      x: 0,
      y: 0,
      width: Math.round(w * factor),
      height: Math.round(h * factor),
      pixelRatio: 1,
    })
    return await toBlob(canvas, 'image/' + format, 0.94)
  } finally {
    scene.destroy()
    images.clear()
    if (canvas) canvas.width = canvas.height = 1
  }
}
