import { fresh, type Collection } from '../data/collection'
import { useEditor } from '../store/editor'
import {
  sizes,
  type Mode,
  type Session,
  type Upload,
  type Composition,
  type Asset,
} from '../types'

interface StoredUpload {
  asset: Asset
  bytes: ArrayBuffer
  mime: string
  thumbBytes: ArrayBuffer
  thumbMime: string
}
const media = new Map<string, { upload: Upload; src: string; thumb: string }>()
export function register(upload: Upload) {
  media.set(upload.asset.id, {
    upload,
    src: URL.createObjectURL(upload.blob),
    thumb: URL.createObjectURL(upload.thumbnail),
  })
}
export function imageUrl(src: string) {
  if (!src.startsWith('local:')) return src
  const [, id, variant] = src.split(':')
  const item = media.get(id)
  return (variant === 'thumb' ? item?.thumb : item?.src) ?? ''
}
function free(id: string) {
  const item = media.get(id)
  if (item) {
    URL.revokeObjectURL(item.src)
    URL.revokeObjectURL(item.thumb)
    media.delete(id)
  }
}
const status = new EventTarget()
let storageStatus = 'on this device'
export const getStatus = () => storageStatus
export const subscribeStatus = (fn: () => void) => {
  status.addEventListener('change', fn)
  return () => status.removeEventListener('change', fn)
}
function storageMessage(msg: string) {
  storageStatus = msg
  status.dispatchEvent(new Event('change'))
}

function request<T>(r: IDBRequest<T>) {
  return new Promise<T>((yes, no) => {
    r.onsuccess = () => yes(r.result)
    r.onerror = () => no(r.error)
  })
}
function complete(tx: IDBTransaction) {
  return new Promise<void>((yes, no) => {
    tx.oncomplete = () => yes()
    tx.onabort = tx.onerror = () => no(tx.error)
  })
}
let db: IDBDatabase | undefined
let prefix = ''
const durable = new Set<string>()
let queue = Promise.resolve()
let writeVersion = 0
let persistedResetMode: Mode | undefined
function persist(mode: Mode, s: Session, erase = false) {
  if (!db) return Promise.reject(new Error('device storage unavailable'))
  const key = prefix + mode,
    version = ++writeVersion
  storageMessage('saving draft…')
  const uploads = s.assets
    .filter((a) => a.src.startsWith('local:'))
    .map((a) => media.get(a.id)?.upload)
    .filter((u): u is Upload => !!u)
  const work = async () => {
    // Some private WebKit stores reject structured-cloned Blob values. Keep
    // their original encoded bytes and MIME types in the same transaction.
    const pending: StoredUpload[] = []
    for (const u of uploads) {
      if (!durable.has(u.asset.id) || erase)
        pending.push({
          asset: u.asset,
          bytes: await u.blob.arrayBuffer(),
          mime: u.blob.type,
          thumbBytes: await u.thumbnail.arrayBuffer(),
          thumbMime: u.thumbnail.type,
        })
    }
    const tx = db!.transaction(['drafts', 'images'], 'readwrite'),
      end = complete(tx),
      images = tx.objectStore('images')
    if (erase) images.delete(IDBKeyRange.bound(key + '/', key + '/\uffff'))
    for (const u of pending) images.put(u, key + '/' + u.asset.id)
    tx.objectStore('drafts').put(
      { version: 1, doc: s.doc, ids: uploads.map((u) => u.asset.id) },
      key,
    )
    await end
    uploads.forEach((u) => durable.add(u.asset.id))
    if (version === writeVersion) storageMessage('saved on this device')
  }
  const result = queue.then(work)
  queue = result.catch(() => {
    if (version === writeVersion)
      storageMessage('storage unavailable · session only')
  })
  return result
}
async function restore(mode: Mode, s: Session) {
  const key = prefix + mode,
    tx = db!.transaction(['drafts', 'images'])
  const [saved, stored] = await Promise.all([
    request(tx.objectStore('drafts').get(key)),
    request<(StoredUpload | Upload)[]>(
      tx
        .objectStore('images')
        .getAll(IDBKeyRange.bound(key + '/', key + '/\uffff')),
    ),
  ])
  if (
    !saved ||
    saved.version !== 1 ||
    !(saved.doc?.ratio in sizes) ||
    !Array.isArray(saved.doc.pieces)
  )
    return s
  const uploads = stored.filter(
    (u) => Array.isArray(saved.ids) && saved.ids.includes(u.asset.id),
  )
  for (const u of uploads) {
    register(
      'bytes' in u
        ? {
            asset: u.asset,
            blob: new Blob([u.bytes], { type: u.mime }),
            thumbnail: new Blob([u.thumbBytes], { type: u.thumbMime }),
          }
        : u,
    )
    durable.add(u.asset.id)
  }
  const assets = [...s.assets, ...uploads.map((u) => u.asset)]
  // Resolve current catalog paths when reopening an older edition. Keep placement
  // and edits while replacing retired sample images with complete source scans.
  const catalog = new Map(assets.map((a) => [a.id, a]))
  const pieces: Composition['pieces'] = []
  for (const p of saved.doc.pieces as Composition['pieces']) {
    const a = catalog.get(p.assetId)
    if (a)
      pieces.push({
        ...p,
        source: a.src,
        height: (p.width * a.height) / a.width,
        z: pieces.length,
      })
  }
  const doc: Composition = { ...saved.doc, pieces }
  return { ...s, assets, doc }
}
let initialization: Promise<void> | undefined
export function initDrafts(c: Collection) {
  if (!initialization)
    initialization = (async () => {
      prefix = import.meta.env.DEV ? 'studio/' : 'public/'
      let sessions = {
        personal: fresh('personal', c.assets),
        demo: fresh('demo', c.assets),
      }
      try {
        const opening = indexedDB.open('final-commit-keepsakes', 1)
        opening.onupgradeneeded = () => {
          opening.result.createObjectStore('drafts')
          opening.result.createObjectStore('images')
        }
        db = await request(opening)
        const [personal, demo] = await Promise.all([
          restore('personal', sessions.personal),
          restore('demo', sessions.demo),
        ])
        sessions = { personal, demo }
      } catch {
        storageMessage('storage unavailable · session only')
      }
      useEditor.setState({ sessions })
      useEditor.subscribe((s, prev) => {
        for (const m of ['demo', 'personal'] as const) {
          const a = s.sessions[m],
            b = prev.sessions[m]
          if (
            m !== persistedResetMode &&
            (a.doc !== b.doc || a.assets !== b.assets) &&
            db
          )
            void persist(m, a).catch(() => {})
        }
      })
    })()
  return initialization
}
export async function resetDraft(mode: Mode, c: Collection) {
  const state = useEditor.getState(),
    old = state.sessions[mode],
    blank = fresh(mode, c.assets)
  // Remove the assets and replace the metadata atomically before clearing
  // memory. A failed transaction leaves the existing draft available to retry.
  if (db) await persist(mode, blank, true)
  persistedResetMode = mode
  try {
    useEditor.setState((current) => ({
      sessions: { ...current.sessions, [mode]: blank },
    }))
  } finally {
    persistedResetMode = undefined
  }
  const ids = old.assets
    .filter((a) => a.src.startsWith('local:'))
    .map((a) => a.id)
  ids.forEach((id) => {
    free(id)
    durable.delete(id)
  })
}
