import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { Kind, Upload } from '../types'
import { loadImage, toBlob } from './render'

export const ACCEPT =
  '.jpg,.jpeg,.png,.webp,.pdf,.heic,.heif,image/jpeg,image/png,image/webp,application/pdf,image/heic,image/heif'
export const maxItems = 48
export type Trim = [number, number, number, number] // left, top, right, bottom, before rotation
export interface Candidate {
  id: string
  name: string
  kind: Kind
  thumb: string
  width: number
  height: number
  checked: boolean
  rotation: number
  trim: Trim
  file?: File
  pdf?: PDFDocumentProxy
  page?: number
}
export async function readPdf(file: File) {
  const pdfjs = await import('pdfjs-dist')
  const { default: worker } = await import(
    'pdfjs-dist/build/pdf.worker.min.mjs?url'
  )
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const resources = new URL('./pdf-resources/', document.baseURI).href
  return pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useSystemFonts: true,
    wasmUrl: resources + 'wasm/',
    standardFontDataUrl: resources + 'standard_fonts/',
    cMapUrl: resources + 'cmaps/',
    cMapPacked: true,
    iccUrl: resources + 'iccs/',
    maxImageSize: 64_000_000,
  }).promise
}
async function pageCanvas(pdf: PDFDocumentProxy, index: number, edge: number) {
  const page = await pdf.getPage(index),
    original = page.getViewport({ scale: 1 })
  const v = page.getViewport({
    scale: edge / Math.max(original.width, original.height),
  })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(v.width))
  canvas.height = Math.max(1, Math.round(v.height))
  try {
    await page.render({ canvas, viewport: v }).promise
    return canvas
  } finally {
    page.cleanup()
  }
}
function paint(
  source: CanvasImageSource,
  w: number,
  h: number,
  trim: Trim,
  rotation: number,
  edge: number,
) {
  const [l, t, r, b] = trim,
    sx = (w * l) / 100,
    sy = (h * t) / 100,
    sw = (w * (100 - l - r)) / 100,
    sh = (h * (100 - t - b)) / 100
  const k = Math.min(1, edge / Math.max(sw, sh)),
    dw = Math.max(1, Math.round(sw * k)),
    dh = Math.max(1, Math.round(sh * k))
  const turn = rotation % 180 !== 0,
    c = document.createElement('canvas')
  c.width = turn ? dh : dw
  c.height = turn ? dw : dh
  const ctx = c.getContext('2d')
  if (!ctx) throw Error('image memory is full. try fewer pages.')
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(c.width / 2, c.height / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.drawImage(source, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh)
  return c
}
async function fileImage(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    if (image.naturalWidth * image.naturalHeight > 65_000_000)
      throw Error('image exceeds 65 megapixels. resize it before importing.')
    return image
  } catch (e) {
    if (/hei[cf]/i.test(file.type + ' ' + file.name))
      throw Error(
        'this browser cannot decode HEIC. export the photo as JPEG or PNG and try again.',
      )
    throw e
  } finally {
    URL.revokeObjectURL(url)
  }
}
export async function candidates(
  file: File,
  kind: Kind,
  remaining: number,
  onCandidate: (item: Candidate) => void,
  onPdf: (doc: PDFDocumentProxy) => void,
  alive: () => boolean,
) {
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  if (file.size > (pdf ? 60 : 30) * 1024 * 1024)
    throw Error(
      'file exceeds the ' + (pdf ? '60 MB PDF' : '30 MB image') + ' limit.',
    )
  if (
    !pdf &&
    !/\.(jpe?g|png|webp|hei[cf])$/i.test(file.name) &&
    !/^image\/(jpeg|png|webp|hei[cf])$/.test(file.type)
  )
    throw Error('use a JPG, PNG, WebP or PDF.')
  const base = {
    kind:
      kind === 'photo' && /certificat/i.test(file.name)
        ? ('certificate' as const)
        : kind,
    name: file.name.replace(/\.[^.]+$/, ''),
    checked: true,
    rotation: 0,
    trim: [0, 0, 0, 0] as Trim,
  }
  if (pdf) {
    const doc = await readPdf(file)
    onPdf(doc)
    if (doc.numPages > 32 || doc.numPages > remaining)
      throw Error(
        'split the PDF into up to ' +
          Math.min(32, remaining) +
          ' pages and try again.',
      )
    for (let page = 1; page <= doc.numPages && alive(); page++) {
      const canvas = await pageCanvas(doc, page, 240)
      const thumb = URL.createObjectURL(
        await toBlob(canvas, 'image/jpeg', 0.82),
      )
      if (alive())
        onCandidate({
          ...base,
          id: crypto.randomUUID(),
          name: base.name + ' · p' + page,
          thumb,
          width: canvas.width,
          height: canvas.height,
          pdf: doc,
          page,
        })
      else URL.revokeObjectURL(thumb)
      canvas.width = canvas.height = 1
    }
  } else {
    const im = await fileImage(file),
      canvas = paint(im, im.width, im.height, base.trim, 0, 240)
    const thumb = URL.createObjectURL(await toBlob(canvas, 'image/png'))
    if (alive())
      onCandidate({
        ...base,
        id: crypto.randomUUID(),
        thumb,
        width: im.width,
        height: im.height,
        file,
      })
    else URL.revokeObjectURL(thumb)
    canvas.width = canvas.height = 1
  }
}
export async function convert(c: Candidate): Promise<Upload> {
  const source = c.pdf
    ? await pageCanvas(c.pdf, c.page!, 3200)
    : await fileImage(c.file!)
  const canvas = paint(
    source,
    source.width,
    source.height,
    c.trim,
    c.rotation,
    3200,
  )
  const thumb = paint(canvas, canvas.width, canvas.height, [0, 0, 0, 0], 0, 280)
  const id = crypto.randomUUID()
  try {
    const lossless =
      c.file?.type === 'image/png' ||
      c.kind === 'sticker' ||
      /\.png$/i.test(c.file?.name ?? '')
    const blob = await toBlob(
      canvas,
      lossless ? 'image/png' : 'image/webp',
      0.94,
    )
    return {
      blob,
      thumbnail: await toBlob(thumb, 'image/webp', 0.83),
      asset: {
        id,
        kind: c.kind,
        name: c.name,
        src: 'local:' + id,
        thumb: 'local:' + id + ':thumb',
        width: canvas.width,
        height: canvas.height,
      },
    }
  } finally {
    canvas.width = canvas.height = thumb.width = thumb.height = 1
    if (source instanceof HTMLCanvasElement) source.width = source.height = 1
  }
}
