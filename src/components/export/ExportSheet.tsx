import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, ExternalLink, Share2, X } from 'lucide-react'
import { renderKeepsake } from '../../lib/export'
import { sizes, type Composition } from '../../types'
import { Modal } from '../common'
export function ExportSheet({
  doc,
  onClose,
  preview,
}: {
  doc: Composition
  onClose: () => void
  preview: boolean
}) {
  const [format, setFormat] = useState<'png' | 'jpeg'>('png'),
    [edge, setEdge] = useState<2000 | 3600>(2000)
  const [result, setResult] = useState<{
      url: string
      file: File
      key: string
    }>(),
    [error, setError] = useState(''),
    [retry, setRetry] = useState(0)
  const key = edge + format + retry,
    ready = result?.key === key ? result : undefined
  useEffect(() => {
    let active = true,
      url = ''
    const controller = new AbortController()
    setError('')
    setResult(undefined)
    renderKeepsake(doc, edge, format, controller.signal)
      .then((blob) => {
        if (!active) return
        url = URL.createObjectURL(blob)
        setResult({
          key,
          url,
          file: new File(
            [blob],
            'final-commit-2026.' + (format === 'png' ? 'png' : 'jpg'),
            { type: blob.type },
          ),
        })
      })
      .catch(() => {
        if (active)
          setError(
            'couldn’t render this page. try standard quality or a smaller composition.',
          )
      })
    return () => {
      active = false
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [doc, edge, format, key])
  const previewDialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = previewDialog.current
    if (preview && d) {
      d.showModal()
      return () => d.close()
    }
  }, [preview])
  const [w, h] = sizes[doc.ratio]
  let canShare = false
  if (
    ready &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      canShare = navigator.canShare({ files: [ready.file] })
    } catch {
      // A restricted browser can reject capability checks. Downloads still work.
    }
  }
  async function share() {
    if (!ready) return
    try {
      await navigator.share({ files: [ready.file], title: 'final commit.' })
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        setError(
          'sharing is unavailable here. use download or open the image below.',
        )
    }
  }
  const img = ready ? (
    <img
      className="export-image"
      src={ready.url}
      alt="finished scrapbook preview"
    />
  ) : !error ? (
    <p role="status">rendering your keepsake…</p>
  ) : null
  if (preview)
    return (
      <dialog
        ref={previewDialog}
        className="clean-preview"
        aria-label="clean preview"
        onCancel={(e) => {
          e.preventDefault()
          onClose()
        }}
      >
        <button autoFocus className="btn preview-close" onClick={onClose}>
          <X size={16} /> back to editing
        </button>
        {img}
        {error && <p role="alert">{error}</p>}
      </dialog>
    )
  return (
    <Modal title="export keepsake" onClose={onClose}>
      <div className="export-preview">{img}</div>
      <div className="export-fields">
        <label className="field">
          format
          <select
            aria-label="export format"
            value={format}
            onChange={(e) => setFormat(e.target.value as typeof format)}
          >
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
          </select>
        </label>
        <label className="field">
          quality
          <select
            aria-label="export quality"
            value={edge}
            onChange={(e) => setEdge(+e.target.value as typeof edge)}
          >
            <option value="2000">standard · 2,000 px</option>
            <option value="3600">high · 3,600 px</option>
          </select>
        </label>
      </div>
      <p className="export-meta">
        {Math.round((w * edge) / Math.max(w, h))} ×{' '}
        {Math.round((h * edge) / Math.max(w, h))} px{' '}
        {ready ? ' · ' + (ready.file.size / 1048576).toFixed(1) + ' MB' : ''}
      </p>
      {error && (
        <div role="alert" className="notice">
          {error} <button onClick={() => setRetry((v) => v + 1)}>retry</button>
        </div>
      )}
      {ready && (
        <>
          <div className="export-actions">
            <a
              className="btn primary"
              href={ready.url}
              download={ready.file.name}
            >
              <ArrowDownToLine size={17} /> download image
            </a>
            {canShare && (
              <button className="btn secondary" onClick={share}>
                <Share2 size={16} /> share image
              </button>
            )}
            <a
              className="text-btn"
              href={ready.url}
              target="_blank"
              rel="noreferrer"
            >
              open full image <ExternalLink size={14} />
            </a>
          </div>
          <p className="save-hint">
            {canShare
              ? 'on iPhone, choose “Save Image” in the share sheet when available.'
              : 'on a phone, open the full image and press and hold to save where supported.'}
          </p>
        </>
      )}
    </Modal>
  )
}
