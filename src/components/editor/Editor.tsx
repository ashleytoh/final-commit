import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  ArrowDownToLine,
  ChevronDown,
  Eye,
  Files,
  Layers3,
  Palette,
  Redo2,
  ShieldCheck,
  SquareDashed,
  Undo2,
  X,
} from 'lucide-react'
import type { Collection } from '../../data/collection'
import type { Kind, Mode } from '../../types'
import {
  addUploads,
  duplicate,
  remove,
  select,
  session,
  travel,
  updatePiece,
  useEditor,
} from '../../store/editor'
import {
  getStatus,
  initDrafts,
  register,
  resetDraft,
  subscribeStatus,
} from '../../lib/drafts'
import { ACCEPT } from '../../lib/imports'
import { Brand, IconButton, Modal } from '../common'
import { Workspace } from '../canvas/Workspace'
import { Library, type Panel } from '../assets/Library'
import { ObjectTools } from './ObjectTools'
import { ExportSheet } from '../export/ExportSheet'
const ImportDialog = lazy(() => import('../assets/ImportDialog'))
export default function Editor({
  mode,
  catalog,
}: {
  mode: Mode
  catalog: Collection
}) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    initDrafts(catalog).then(() => {
      if (live) {
        useEditor.setState({ mode })
        setReady(true)
      }
    })
    return () => {
      live = false
    }
  }, [catalog, mode])
  const current = useEditor((s) => s.mode)
  if (!ready || mode !== current)
    return <div className="loading">opening your draft…</div>
  return <Studio key={mode} mode={mode} catalog={catalog} />
}
function Studio({ mode, catalog }: { mode: Mode; catalog: Collection }) {
  const s = useEditor((st) => st.sessions[mode]),
    p = s.doc.pieces.find((p) => p.id === s.selected)
  const [dialog, setDialog] = useState<
      'preview' | 'export' | 'menu' | 'reset' | null
    >(null),
    [panel, setPanel] = useState<Panel>('assets')
  const [drawer, setDrawer] = useState(false),
    [filter, setFilter] = useState<Kind | 'all'>('all'),
    [message, setMessage] = useState('')
  const [files, setFiles] = useState<File[]>(),
    [kind, setKind] = useState<Kind>('photo'),
    input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 8000)
    return () => clearTimeout(timer)
  }, [message])
  const status = useSyncExternalStore(subscribeStatus, getStatus)
  function upload(k: Kind) {
    setKind(k)
    input.current?.click()
  }
  function openPanel(tab: Panel) {
    setPanel(tab)
    setDrawer(true)
  }
  useEffect(() => {
    const cb = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (
        dialog ||
        files ||
        document.querySelector('dialog[open]') ||
        target.isContentEditable ||
        ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)
      )
        return
      const mod = e.metaKey || e.ctrlKey,
        key = e.key.toLowerCase(),
        piece = session().doc.pieces.find((o) => o.id === session().selected)
      if (mod && key === 'z') {
        e.preventDefault()
        travel(e.shiftKey ? 'redo' : 'undo')
      } else if (e.ctrlKey && key === 'y') {
        e.preventDefault()
        travel('redo')
      } else if (mod && key === 'd' && piece) {
        e.preventDefault()
        duplicate()
      } else if (key === 'escape') {
        select(null)
        setDrawer(false)
      } else if ((key === 'delete' || key === 'backspace') && piece) {
        e.preventDefault()
        remove()
      } else if (
        piece &&
        !piece.locked &&
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)
      ) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        updatePiece(piece.id, {
          x:
            piece.x +
            (key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0),
          y:
            piece.y +
            (key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0),
        })
      }
    }
    window.addEventListener('keydown', cb)
    return () => window.removeEventListener('keydown', cb)
  }, [dialog, files])
  const reset = async () => {
    try {
      await resetDraft(mode, catalog)
      setMessage(
        mode === 'demo'
          ? 'original arrangement restored.'
          : 'personal draft cleared.',
      )
    } catch {
      setMessage(
        'device storage could not be cleared. your draft is still available.',
      )
    }
    setDialog(null)
  }
  const openFiles = (newFiles: File[]) => {
    if (newFiles.length) setFiles(newFiles)
  }
  return (
    <div
      className="studio"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault()
      }}
      onDrop={(e) => {
        if (e.defaultPrevented || !e.dataTransfer.files.length) return
        e.preventDefault()
        setKind(filter === 'all' ? 'photo' : filter)
        openFiles(Array.from(e.dataTransfer.files))
      }}
    >
      <header className="studio-header">
        <Brand />
        <div className="header-separator" />
        <button className="mode-btn" onClick={() => setDialog('menu')}>
          {mode === 'demo' ? 'demo scrapbook' : 'my scrapbook'}{' '}
          <ChevronDown size={14} />
        </button>
        <div className="global-actions">
          <IconButton
            label="undo"
            disabled={!s.past.length}
            onClick={() => travel('undo')}
          >
            <Undo2 />
          </IconButton>
          <IconButton
            label="redo"
            disabled={!s.future.length}
            onClick={() => travel('redo')}
          >
            <Redo2 />
          </IconButton>
          <i />
          <button
            className="preview-btn"
            aria-label="preview"
            onClick={() => setDialog('preview')}
          >
            <Eye size={17} />
            <span>preview</span>
          </button>
          <button
            className="btn primary export-trigger"
            onClick={() => setDialog('export')}
            aria-label="export keepsake"
          >
            <ArrowDownToLine size={16} />
            <span>export keepsake</span>
          </button>
        </div>
      </header>
      <div className="editor-body">
        <Library
          {...{
            s,
            tab: panel,
            setTab: setPanel,
            drawer,
            setDrawer,
            upload,
            filter,
            setFilter,
          }}
        />
        <main className="workspace">
          <div className="workspace-title">
            <div>
              <span className="status-dot" />
              <h1>{mode === 'demo' ? 'demo composition' : 'my composition'}</h1>
            </div>
            <button onClick={() => openPanel('paper')}>
              <SquareDashed size={13} />
              {s.doc.ratio}
            </button>
          </div>
          <Workspace
            s={s}
            onUpload={() => upload('certificate')}
            onDropFiles={(f) => {
              setKind(filter === 'all' ? 'photo' : filter)
              openFiles(f)
            }}
            onError={setMessage}
          />
          {p && (
            <ObjectTools
              p={p}
              name={s.assets.find((a) => a.id === p.assetId)?.name ?? 'piece'}
              ratio={s.doc.ratio}
            />
          )}
          <div className="mobile-panel-bar">
            {(
              [
                ['assets', Files],
                ['layers', Layers3],
                ['paper', Palette],
              ] as const
            ).map(([tab, Icon]) => (
              <button onClick={() => openPanel(tab)} key={tab}>
                <Icon size={18} />
                {tab}
              </button>
            ))}
          </div>
        </main>
      </div>
      <footer className="studio-footer">
        <span>
          <ShieldCheck size={13} /> your photos stay on your device.
        </span>
        <span role="status">{status}</span>
      </footer>
      {drawer && (
        <button
          className="drawer-backdrop"
          aria-label="close library"
          onClick={() => setDrawer(false)}
        />
      )}
      {message && (
        <div className="toast" role="status">
          {message}
          <IconButton label="dismiss message" onClick={() => setMessage('')}>
            <X />
          </IconButton>
        </div>
      )}
      <input
        className="sr-only"
        ref={input}
        aria-label="upload local files"
        type="file"
        tabIndex={-1}
        multiple
        accept={ACCEPT}
        onChange={(e) => {
          openFiles(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      {files && (
        <Suspense fallback={<div className="toast">opening importer…</div>}>
          <ImportDialog
            files={files}
            kind={kind}
            onClose={() => setFiles(undefined)}
            onImport={(uploads, place) => {
              uploads.forEach(register)
              addUploads(
                uploads.map((u) => u.asset),
                place,
              )
              setFiles(undefined)
              setPanel('assets')
              setFilter('all')
              setDrawer(
                !place && !uploads.some((u) => u.asset.kind === 'certificate'),
              )
              setMessage(
                uploads.length +
                  ' ' +
                  (uploads.length === 1 ? 'piece added' : 'pieces added') +
                  ' to your library.',
              )
            }}
          />
        </Suspense>
      )}
      {(dialog === 'preview' || dialog === 'export') && (
        <ExportSheet
          doc={s.doc}
          preview={dialog === 'preview'}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'menu' && (
        <Modal title="your workspace" onClose={() => setDialog(null)}>
          <div className="mode-options">
            {(['personal', 'demo'] as const).map((m) => (
              <a
                key={m}
                href={'#' + m}
                className={m === mode ? 'current' : ''}
                onClick={() => setDialog(null)}
              >
                {m === 'personal' ? 'my scrapbook' : 'demo scrapbook'}{' '}
                <span>{m === mode ? 'current' : 'open →'}</span>
              </a>
            ))}
          </div>
          <p className="muted">
            each mode keeps its own local draft. clearing browser data or
            closing a private session may remove your work.
          </p>
          <button
            className="text-btn danger"
            onClick={() => setDialog('reset')}
          >
            {mode === 'demo' ? 'reset demo' : 'clear personal draft'}
          </button>
        </Modal>
      )}
      {dialog === 'reset' && (
        <Modal
          title={
            mode === 'demo' ? 'reset this demo?' : 'clear your personal draft?'
          }
          onClose={() => setDialog(null)}
        >
          <p className="muted">
            this removes the composition, uploaded files and editing history for
            this mode from this device.
          </p>
          <div className="modal-foot">
            <button className="btn secondary" onClick={() => setDialog(null)}>
              cancel
            </button>
            <button className="btn primary" onClick={reset}>
              {mode === 'demo' ? 'reset demo' : 'clear draft'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
