import type { Asset, Composition, Mode, Piece, Session } from '../types'
import { sizes } from '../types'

export interface Collection {
  assets: Asset[]
}
export async function collection(): Promise<Collection> {
  const r = await fetch('./assets/manifest.json')
  if (!r.ok)
    throw new Error('the collection could not load. refresh to try again.')
  const assets: Asset[] = await r.json()
  return { assets }
}

export function newPiece(
  asset: Asset,
  doc: Composition,
  x?: number,
  y?: number,
): Piece {
  const [w, h] = sizes[doc.ratio]
  const fraction = {
    certificate: 0.7,
    photo: 0.32,
    sticker: 0.2,
    memorabilia: 0.37,
  }[asset.kind]
  const width = Math.min(w * fraction, (h * 0.68 * asset.width) / asset.height)
  const stagger = (doc.pieces.length % 5) * 13
  return {
    id: crypto.randomUUID(),
    assetId: asset.id,
    source: asset.src,
    kind: asset.kind,
    x: x ?? w / 2 + stagger,
    y: y ?? h / 2 + stagger,
    width,
    height: (width * asset.height) / asset.width,
    rotation: 0,
    z: doc.pieces.length,
    opacity: 1,
    locked: false,
    shadow: {
      color: '#302638',
      blur: asset.kind === 'sticker' ? 3 : 10,
      offsetY: asset.kind === 'sticker' ? 2 : 5,
      opacity: 0.23,
    },
  }
}

export function fresh(mode: Mode, catalog: Asset[]): Session {
  const assets = mode === 'demo' ? catalog : catalog.filter((a) => a.shared)
  const doc: Composition = {
    ratio: '4:5',
    background: mode === 'demo' ? '#e9e3ef' : '#f8f7f5',
    pieces: [],
  }
  if (mode === 'demo') {
    const layout: [string, number, number, number, number][] = [
      ['certificate', 0.5, 0.5, 0.8, -5],
      ['photo-trio', 0.34, 0.197, 0.3, -12],
      ['photo-duo', 0.76, 0.33, 0.3, 13],
      ['photo-dinner', 0.57, 0.78, 0.32, 7],
      ['foil', 0.612, 0.126, 0.34, 6],
      ['love', 0.21, 0.763, 0.2, -12],
      ['rainbow', 0.81, 0.61, 0.2, -16],
    ]
    for (const [id, x, y, w, angle] of layout) {
      const a = assets.find((a) => a.id === id)
      if (!a) continue
      const piece = newPiece(a, doc, 960 * x, 1200 * y)
      doc.pieces.push({
        ...piece,
        width: w * 960,
        height: (w * 960 * a.height) / a.width,
        rotation: angle,
      })
    }
  }
  return { assets, doc, past: [], future: [], selected: null }
}
