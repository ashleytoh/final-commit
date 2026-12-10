import { useEffect, useRef, useState } from 'react'
import { Crop, RotateCw } from 'lucide-react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { categories, type Kind, type Upload } from '../../types'
import {
  candidates,
  convert,
  maxItems,
  type Candidate,
  type Trim,
} from '../../lib/imports'
import { Modal } from '../common'
export default function ImportDialog({
  files,
  kind,
  onClose,
  onImport,
}: {
  files: File[]
  kind: Kind
  onClose: () => void
  onImport: (uploads: Upload[], place: boolean) => void
}) {
  const [items, setItems] = useState<Candidate[]>([]),
    [busy, setBusy] = useState('reading files…'),
    [errors, setErrors] = useState<string[]>([])
  const [place, setPlace] = useState(false),
    [editing, setEditing] = useState<string>(),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    const urls: string[] = [],
      docs: PDFDocumentProxy[] = []
    let count = 0,
      live = true
    async function read() {
      for (const file of files) {
        if (!live) break
        if (count >= maxItems) {
          setErrors((a) => [...a, 'import up to 48 items at a time.'])
          break
        }
        setBusy('reading ' + file.name + '…')
        try {
          await candidates(
            file,
            kind,
            maxItems - count,
            (c) => {
              urls.push(c.thumb)
              count++
              setItems((old) => [...old, c])
            },
            (pdf) => {
              if (live) docs.push(pdf)
              else void pdf.destroy()
            },
            () => live,
          )
        } catch (e) {
          if (live)
            setErrors((a) => [...a, file.name + ' — ' + (e as Error).message])
        }
      }
      if (live) setBusy('')
    }
    void read()
    return () => {
      live = false
      alive.current = false
      urls.forEach((u) => URL.revokeObjectURL(u))
      docs.forEach((d) => void d.destroy())
    }
  }, [files, kind])
  const patch = (id: string, v: Partial<Candidate>) =>
    setItems((old) => old.map((c) => (c.id === id ? { ...c, ...v } : c)))
  const checked = items.filter((c) => c.checked),
    edit = items.find((c) => c.id === editing)
  async function finish() {
    const uploads: Upload[] = []
    for (const [i, c] of checked.entries()) {
      if (!alive.current) return
      setBusy('preparing ' + (i + 1) + ' of ' + checked.length + '…')
      try {
        uploads.push(await convert(c))
      } catch (e) {
        if (alive.current) {
          setErrors((a) => [...a, c.name + ' — ' + (e as Error).message])
          setBusy('')
        }
        return
      }
    }
    if (alive.current) onImport(uploads, place)
  }
  return (
    <Modal title="import memorabilia" wide onClose={onClose}>
      <p className="muted">choose the pieces to keep in your library.</p>
      {errors.length > 0 && (
        <div role="alert" className="notice">
          {errors.map((m, i) => (
            <p key={i}>{m}</p>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <>
          <div className="import-actions">
            <button
              onClick={() =>
                setItems((v) => v.map((c) => ({ ...c, checked: true })))
              }
            >
              select all
            </button>
            <button
              onClick={() =>
                setItems((v) => v.map((c) => ({ ...c, checked: false })))
              }
            >
              clear selection
            </button>
            <label>
              category for all{' '}
              <select
                aria-label="category for all"
                value=""
                onChange={(e) =>
                  setItems((v) =>
                    v.map((c) => ({ ...c, kind: e.target.value as Kind })),
                  )
                }
              >
                <option value="">choose…</option>
                {Object.entries(categories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="import-grid">
            {items.map((c) => (
              <article key={c.id}>
                <label className="import-thumb">
                  <input
                    type="checkbox"
                    aria-label={'import ' + c.name}
                    checked={c.checked}
                    onChange={(e) => patch(c.id, { checked: e.target.checked })}
                  />
                  <img
                    src={c.thumb}
                    alt=""
                    style={{
                      transform: 'rotate(' + c.rotation + 'deg)',
                      clipPath:
                        'inset(' +
                        [c.trim[1], c.trim[2], c.trim[3], c.trim[0]].join(
                          '% ',
                        ) +
                        '%)',
                    }}
                  />
                </label>
                <strong>{c.name}</strong>
                <select
                  aria-label={'category for ' + c.name}
                  value={c.kind}
                  onChange={(e) =>
                    patch(c.id, { kind: e.target.value as Kind })
                  }
                >
                  {Object.entries(categories).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <button
                  className="text-btn"
                  onClick={() =>
                    setEditing(editing === c.id ? undefined : c.id)
                  }
                >
                  <Crop size={14} /> crop & turn
                </button>
              </article>
            ))}
          </div>
        </>
      )}
      {edit && (
        <div className="crop-box">
          <div className="crop-preview">
            <img
              src={edit.thumb}
              alt="crop preview"
              style={{
                transform: 'rotate(' + edit.rotation + 'deg)',
                clipPath:
                  'inset(' +
                  [edit.trim[1], edit.trim[2], edit.trim[3], edit.trim[0]].join(
                    '% ',
                  ) +
                  '%)',
              }}
            />
          </div>
          <div>
            <button
              className="text-btn"
              onClick={() =>
                patch(edit.id, { rotation: (edit.rotation + 90) % 360 })
              }
            >
              <RotateCw size={15} /> turn 90°
            </button>
            {['left', 'top', 'right', 'bottom'].map((v, i) => (
              <label key={v}>
                {v}{' '}
                <input
                  aria-label={'crop ' + v}
                  type="range"
                  min="0"
                  max="45"
                  value={edit.trim[i]}
                  onChange={(e) => {
                    const trim = [...edit.trim] as Trim
                    trim[i] = +e.target.value
                    patch(edit.id, { trim })
                  }}
                />{' '}
                {edit.trim[i]}%
              </label>
            ))}
          </div>
        </div>
      )}
      {busy && (
        <p className="busy" role="status">
          {busy}
        </p>
      )}
      <div className="modal-foot">
        <label className="check-label">
          <input
            type="checkbox"
            checked={place}
            onChange={(e) => setPlace(e.target.checked)}
          />{' '}
          also place on canvas
        </label>
        <button
          disabled={!!busy || !checked.length}
          className="btn primary"
          onClick={finish}
        >
          import {checked.length || ''}{' '}
          {checked.length === 1 ? 'piece' : 'pieces'}
        </button>
      </div>
    </Modal>
  )
}
