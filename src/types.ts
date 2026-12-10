export type Kind = 'certificate' | 'photo' | 'sticker' | 'memorabilia'
export type Mode = 'personal' | 'demo'
export interface Asset {
  id: string
  name: string
  kind: Kind
  src: string
  thumb: string
  width: number
  height: number
  shared?: boolean
}
export interface Piece {
  id: string
  assetId: string
  source: string
  kind: Kind
  x: number
  y: number
  width: number
  height: number
  rotation: number
  z: number
  opacity: number
  locked: boolean
  shadow: { color: string; blur: number; offsetY: number; opacity: number }
}
export interface Composition {
  ratio: Ratio
  background: string
  pieces: Piece[]
}
export const sizes = {
  '4:5': [960, 1200],
  '4:3': [1200, 900],
  '1:1': [1000, 1000],
  '9:16': [720, 1280],
  '16:9': [1280, 720],
} as const
export type Ratio = keyof typeof sizes
export const categories: Record<Kind, string> = {
  certificate: 'certificates',
  photo: 'photos',
  sticker: 'stickers',
  memorabilia: 'memorabilia',
}
export interface Upload {
  asset: Asset
  blob: Blob
  thumbnail: Blob
}
export interface Session {
  doc: Composition
  past: Composition[]
  future: Composition[]
  assets: Asset[]
  selected: string | null
}
