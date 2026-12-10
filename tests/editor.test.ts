import { beforeEach, describe, expect, it } from 'vitest'
import manifest from '../public/assets/manifest.json'
import { fresh, newPiece } from '../src/data/collection'
import {
  add,
  addUploads,
  background,
  duplicate,
  historyLimit,
  ratio,
  remove,
  reorder,
  resizePage,
  select,
  session,
  travel,
  updatePiece,
  useEditor,
} from '../src/store/editor'
import { sizes, type Asset, type Ratio } from '../src/types'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
const assets = manifest as Asset[],
  sticker = assets.find((a) => a.id === 'love')!,
  cert = assets.find((a) => a.id === 'certificate')!
beforeEach(() => {
  useEditor.setState({
    mode: 'personal',
    sessions: {
      personal: fresh('personal', assets),
      demo: fresh('demo', assets),
    },
  })
})
describe('collections and coordinates', () => {
  it('exposes only shared stickers in personal mode and seven editable items in demo', () => {
    expect(
      session().assets.every((a) => a.shared && a.kind === 'sticker'),
    ).toBe(true)
    expect(session().assets.length).toBe(5)
    expect(session().doc.pieces).toHaveLength(0)
    const d = fresh('demo', assets)
    expect(d.doc.pieces).toHaveLength(7)
    expect(
      d.doc.pieces.every((p) => p.id && p.opacity === 1 && !p.locked),
    ).toBe(true)
    expect(d.assets.find((a) => a.id === 'menu')).toBeDefined()
    expect(d.doc.pieces.find((p) => p.assetId === 'menu')).toBeUndefined()
  })
  it('resolves every full image and thumbnail in the production manifest', () => {
    for (const a of assets) {
      expect(a.width * a.height).toBeGreaterThan(0)
      for (const f of [a.src, a.thumb])
        expect(existsSync(resolve('public', f))).toBe(true)
    }
    expect(JSON.stringify(assets)).not.toMatch(
      /demo\/studies|\.local-assets|sample-certificate/i,
    )
  })
  it('retains intrinsic aspect for every asset', () => {
    for (const a of assets) {
      const p = newPiece(a, session().doc)
      expect(p.width / p.height).toBeCloseTo(a.width / a.height)
    }
  })
  it('places a first imported certificate centrally and keeps subsequent photos available', () => {
    add(sticker)
    addUploads([cert, assets.find((a) => a.kind === 'photo')!], false)
    const p = session().doc.pieces.at(-1)!
    expect([p.x, p.y]).toEqual([480, 600])
    expect(p.kind).toBe('certificate')
    expect(session().doc.pieces).toHaveLength(2)
  })
  it.each(Object.keys(sizes))(
    'fits the composition proportionally to %s',
    (r) => {
      const d = fresh('demo', assets).doc,
        result = resizePage(d, r as Ratio)
      const [w, h] = sizes[r as Ratio],
        k = Math.min(w / 960, h / 1200)
      result.pieces.forEach((p, i) => {
        const orig = d.pieces[i]
        expect(p.x).toBeCloseTo(w / 2 + (orig.x - 480) * k)
        expect(p.y).toBeCloseTo(h / 2 + (orig.y - 600) * k)
        expect(p.width / p.height).toBeCloseTo(orig.width / orig.height)
        expect(p.rotation).toBe(orig.rotation)
      })
    },
  )
})
describe('operations and history', () => {
  it('preserves z-order on selection and moving; all four explicit layer commands work', () => {
    add(sticker)
    add(sticker)
    add(sticker)
    const ids = session().doc.pieces.map((p) => p.id)
    select(ids[0])
    updatePiece(ids[0], { x: 8, y: 16 })
    expect(session().doc.pieces.map((p) => p.id)).toEqual(ids)
    for (const [cmd, index] of [
      ['forward', 1],
      ['front', 2],
      ['backward', 1],
      ['back', 0],
    ] as const) {
      reorder(cmd)
      expect(session().doc.pieces[index].id).toBe(ids[0])
      expect(session().doc.pieces.map((p) => p.z)).toEqual([0, 1, 2])
    }
  })
  it('locks changes and removal, duplicates with unique ids and unlocks explicitly', () => {
    add(sticker)
    const id = session().selected!
    updatePiece(id, { locked: true })
    const doc = session().doc
    updatePiece(id, { rotation: 30 })
    remove()
    expect(session().doc).toBe(doc)
    duplicate()
    expect(session().selected).not.toBe(id)
    expect(session().doc.pieces.at(-1)?.locked).toBe(false)
    remove()
    select(id)
    updatePiece(id, { locked: false })
    remove()
    expect(session().doc.pieces).toHaveLength(0)
  })
  it('restores every meaningful operation exactly, including page settings', () => {
    const states = [session().doc]
    const ops = [
      () => add(sticker),
      () => updatePiece(session().selected!, { x: -35, y: 800 }),
      () =>
        updatePiece(session().selected!, {
          width: 58,
          height: 42,
          rotation: -23,
        }),
      duplicate,
      () => reorder('back'),
      () => background('#112233'),
      () => ratio('16:9'),
      remove,
    ]
    for (const op of ops) {
      op()
      states.push(session().doc)
    }
    for (let i = states.length - 2; i >= 0; i--) {
      travel('undo')
      expect(session().doc).toEqual(states[i])
    }
    for (let i = 1; i < states.length; i++) {
      travel('redo')
      expect(session().doc).toEqual(states[i])
    }
  })
  it('bounds history and invalidates redo on a new edit', () => {
    add(sticker)
    for (let i = 0; i < historyLimit + 10; i++)
      updatePiece(session().selected!, { x: i })
    expect(session().past.length).toBe(historyLimit)
    travel('undo')
    background('#122456')
    expect(session().future).toHaveLength(0)
  })
})
it('fits rotated and off-page pieces together in one reversible step', async () => {
  const { fitComposition } = await import('../src/store/editor')
  add(sticker, -850, -700)
  add(sticker, 3400, 2500)
  updatePiece(session().selected!, { rotation: 67 })
  const before = session().doc
  fitComposition()
  for (const [i, p] of session().doc.pieces.entries()) {
    expect(p.x).toBeGreaterThan(0)
    expect(p.x).toBeLessThan(960)
    expect(p.y).toBeGreaterThan(0)
    expect(p.y).toBeLessThan(1200)
    expect(p.width / p.height).toBeCloseTo(
      before.pieces[i].width / before.pieces[i].height,
    )
    expect(p.rotation).toBe(before.pieces[i].rotation)
  }
  travel('undo')
  expect(session().doc).toEqual(before)
})

it('uses all eleven full polaroid scans at their original dimensions', () => {
  const native: Record<string, number[]> = {
    'photo-group': [1390, 1729],
    'photo-duo-alt': [1528, 1870],
    'photo-neon': [1460, 1810],
    'photo-trio': [1221, 1505],
    'photo-duo': [1369, 1717],
    'photo-dinner': [1347, 1695],
    'photo-trio-alt': [1220, 1504],
    'photo-two': [1361, 1662],
    'photo-all': [1253, 1549],
    'photo-heart-first': [1043, 1283],
    'photo-dinner-first': [1505, 1560],
  }
  for (const [id, dimensions] of Object.entries(native)) {
    const a = assets.find((entry) => entry.id === id)!
    expect(a.src).toBe('./assets/demo/polaroids/' + id + '.webp')
    expect([a.width, a.height]).toEqual(dimensions)
  }
  expect(assets.find((a) => a.id === 'pass')?.name).toBe('participant pass')
  expect(assets.find((a) => a.id === 'certificate')?.name).toBe(
    'participant certificate',
  )
  expect(existsSync(resolve('public/assets/demo/studies'))).toBe(false)
})
