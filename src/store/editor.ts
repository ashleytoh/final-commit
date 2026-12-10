import { create } from 'zustand'
import { fresh, newPiece } from '../data/collection'
import {
  sizes,
  type Asset,
  type Composition,
  type Mode,
  type Piece,
  type Ratio,
  type Session,
} from '../types'

export const historyLimit = 50
export function record(s: Session, doc: Composition): Session {
  const pieces = doc.pieces.map((p, z) => (p.z === z ? p : { ...p, z }))
  return {
    ...s,
    doc: { ...doc, pieces },
    past: [...s.past.slice(1 - historyLimit), s.doc],
    future: [],
  }
}
export function resizePage(doc: Composition, ratio: Ratio): Composition {
  const [w, h] = sizes[doc.ratio],
    [nw, nh] = sizes[ratio],
    factor = Math.min(nw / w, nh / h)
  return {
    ...doc,
    ratio,
    pieces: doc.pieces.map((p) => ({
      ...p,
      x: nw / 2 + (p.x - w / 2) * factor,
      y: nh / 2 + (p.y - h / 2) * factor,
      width: p.width * factor,
      height: p.height * factor,
      shadow: {
        ...p.shadow,
        blur: p.shadow.blur * factor,
        offsetY: p.shadow.offsetY * factor,
      },
    })),
  }
}
interface Store {
  mode: Mode
  sessions: Record<Mode, Session>
  change: (fn: (s: Session) => Session) => void
}
export const useEditor = create<Store>((set) => ({
  mode: 'personal',
  sessions: { personal: fresh('personal', []), demo: fresh('demo', []) },
  change: (fn) =>
    set((state) => {
      const before = state.sessions[state.mode],
        after = fn(before)
      return before === after
        ? state
        : { sessions: { ...state.sessions, [state.mode]: after } }
    }),
}))
export const session = () => {
  const s = useEditor.getState()
  return s.sessions[s.mode]
}
const change = (fn: (s: Session) => Session) => useEditor.getState().change(fn)
export const select = (id: string | null) =>
  change((s) => ({ ...s, selected: id }))
export function add(asset: Asset, x?: number, y?: number) {
  change((s) => {
    const p = newPiece(asset, s.doc, x, y)
    return {
      ...record(s, { ...s.doc, pieces: [...s.doc.pieces, p] }),
      selected: p.id,
    }
  })
}
export function addUploads(assets: Asset[], place: boolean) {
  change((s) => {
    const doc = { ...s.doc, pieces: [...s.doc.pieces] }
    let selected = s.selected
    const [w, h] = sizes[doc.ratio]
    for (const a of assets) {
      const firstCert =
        a.kind === 'certificate' &&
        !doc.pieces.some((p) => p.kind === 'certificate')
      if (firstCert || place) {
        const p = firstCert ? newPiece(a, doc, w / 2, h / 2) : newPiece(a, doc)
        doc.pieces.push(p)
        selected = p.id
      }
    }
    return {
      ...(doc.pieces.length !== s.doc.pieces.length ? record(s, doc) : s),
      assets: [...s.assets, ...assets],
      selected,
    }
  })
}
export function updatePiece(id: string, patch: Partial<Piece>) {
  change((s) => {
    const p = s.doc.pieces.find((p) => p.id === id)
    if (!p || (p.locked && !('locked' in patch))) return s
    return record(s, {
      ...s.doc,
      pieces: s.doc.pieces.map((o) => (o === p ? { ...o, ...patch } : o)),
    })
  })
}
export function remove() {
  change((s) => {
    if (!s.doc.pieces.some((p) => p.id === s.selected && !p.locked)) return s
    return {
      ...record(s, {
        ...s.doc,
        pieces: s.doc.pieces.filter((p) => p.id !== s.selected),
      }),
      selected: null,
    }
  })
}
export function duplicate() {
  change((s) => {
    const p = s.doc.pieces.find((p) => p.id === s.selected)
    if (!p) return s
    const copy = {
      ...p,
      id: crypto.randomUUID(),
      x: p.x + 20,
      y: p.y + 20,
      locked: false,
    }
    return {
      ...record(s, { ...s.doc, pieces: [...s.doc.pieces, copy] }),
      selected: copy.id,
    }
  })
}
export function reorder(direction: 'front' | 'back' | 'forward' | 'backward') {
  change((s) => {
    const items = [...s.doc.pieces],
      i = items.findIndex((p) => p.id === s.selected)
    if (i < 0 || items[i].locked) return s
    const to = {
      front: items.length - 1,
      back: 0,
      forward: Math.min(items.length - 1, i + 1),
      backward: Math.max(0, i - 1),
    }[direction]
    if (i === to) return s
    items.splice(to, 0, items.splice(i, 1)[0])
    return record(s, { ...s.doc, pieces: items })
  })
}
export function travel(direction: 'undo' | 'redo') {
  change((s) => {
    const undo = direction === 'undo',
      doc = (undo ? s.past : s.future).at(-1)
    if (!doc) return s
    return {
      ...s,
      doc,
      selected: doc.pieces.some((p) => p.id === s.selected) ? s.selected : null,
      past: undo ? s.past.slice(0, -1) : [...s.past, s.doc],
      future: undo ? [...s.future, s.doc] : s.future.slice(0, -1),
    }
  })
}
export function background(color: string) {
  change((s) =>
    color === s.doc.background ? s : record(s, { ...s.doc, background: color }),
  )
}
export function ratio(r: Ratio) {
  change((s) => (r === s.doc.ratio ? s : record(s, resizePage(s.doc, r))))
}
export function scalePiece(p: Piece, factor: number) {
  const w = Math.max(20, Math.min(4800, p.width * factor))
  updatePiece(p.id, { width: w, height: (w * p.height) / p.width })
}

export function fitComposition() {
  change((s) => {
    if (!s.doc.pieces.length) return s
    const [w, h] = sizes[s.doc.ratio]
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (const p of s.doc.pieces) {
      const radians = (p.rotation * Math.PI) / 180,
        c = Math.abs(Math.cos(radians)),
        sin = Math.abs(Math.sin(radians))
      const halfW = (p.width * c + p.height * sin) / 2 + p.shadow.blur
      const halfH = (p.width * sin + p.height * c) / 2 + p.shadow.blur
      left = Math.min(left, p.x - halfW)
      right = Math.max(right, p.x + halfW)
      top = Math.min(top, p.y - halfH)
      bottom = Math.max(bottom, p.y + halfH + p.shadow.offsetY)
    }
    const factor = Math.min(
      1,
      (w * 0.94) / (right - left),
      (h * 0.94) / (bottom - top),
    )
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2
    return record(s, {
      ...s.doc,
      pieces: s.doc.pieces.map((p) => ({
        ...p,
        x: w / 2 + (p.x - cx) * factor,
        y: h / 2 + (p.y - cy) * factor,
        width: p.width * factor,
        height: p.height * factor,
        shadow: {
          ...p.shadow,
          blur: p.shadow.blur * factor,
          offsetY: p.shadow.offsetY * factor,
        },
      })),
    })
  })
}
