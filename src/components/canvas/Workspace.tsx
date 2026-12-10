import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Konva from 'konva'
import { Stage, Layer, Image as KImage, Rect, Transformer } from 'react-konva'
import { FilePlus2, Hand, Maximize, Minus, Plus, Pointer } from 'lucide-react'
import { add, select, updatePiece } from '../../store/editor'
import { sizes, type Piece, type Session } from '../../types'
import { imageUrl } from '../../lib/drafts'
import { loadImage, properties } from '../../lib/render'
import { paperImage, paperFill } from '../../lib/paper'
import { IconButton } from '../common'
function Paper({
  piece,
  interactive,
  onError,
}: {
  piece: Piece
  interactive: boolean
  onError: (m: string) => void
}) {
  const [image, setImage] = useState<HTMLImageElement>()
  useEffect(() => {
    let live = true
    loadImage(imageUrl(piece.source))
      .then((i) => {
        if (live) setImage(i)
      })
      .catch(() => {
        if (live)
          onError('one image could not load. reopen the workspace to retry.')
      })
    return () => {
      live = false
    }
  }, [piece.source, onError])
  return (
    <KImage
      id={piece.id}
      image={image}
      {...properties(piece)}
      listening={interactive}
      draggable={interactive && !piece.locked}
      onMouseDown={() => select(piece.id)}
      onTouchStart={() => select(piece.id)}
      onDragEnd={(e) =>
        updatePiece(piece.id, { x: e.target.x(), y: e.target.y() })
      }
      onTransformEnd={(e) => {
        const n = e.target,
          width = n.width() * n.scaleX()
        const patch = {
          x: n.x(),
          y: n.y(),
          width,
          height: (width * piece.height) / piece.width,
          rotation: n.rotation(),
        }
        n.scale({ x: 1, y: 1 })
        updatePiece(piece.id, patch)
      }}
    />
  )
}
export function Workspace({
  s,
  onUpload,
  onDropFiles,
  onError,
}: {
  s: Session
  onUpload: () => void
  onDropFiles: (files: File[]) => void
  onError: (m: string) => void
}) {
  const viewport = useRef<HTMLDivElement>(null),
    stage = useRef<Konva.Stage>(null),
    tr = useRef<Konva.Transformer>(null)
  const [box, setBox] = useState({ w: 1, h: 1 }),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState(false)
  const gesture = useRef<{
    x: number
    y: number
    left: number
    top: number
  } | null>(null)
  const [texture, setTexture] = useState<HTMLImageElement>()
  useEffect(() => {
    let live = true
    paperImage(s.doc.background)
      .then((im) => {
        if (live) setTexture(im)
      })
      .catch(() => {
        if (live)
          onError(
            'wood texture could not load. choose a solid paper or reopen the page.',
          )
      })
    return () => {
      live = false
    }
  }, [s.doc.background, onError])
  const [w, h] = sizes[s.doc.ratio],
    selected = s.doc.pieces.find((p) => p.id === s.selected)
  useLayoutEffect(() => {
    const el = viewport.current!
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    update()
    const obs = new ResizeObserver(update)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  const pad = box.w < 600 ? 20 : 48
  const scale =
    Math.max(0.01, Math.min((box.w - pad * 2) / w, (box.h - pad * 2) / h)) *
    zoom
  useLayoutEffect(() => {
    const node = stage.current?.findOne(
      (n: Konva.Node) => n.id() === s.selected,
    )
    if (tr.current) {
      tr.current.nodes(node && selected && !pan ? [node] : [])
      tr.current.forceUpdate()
      tr.current.getLayer()?.batchDraw()
    }
  }, [s.doc, selected, s.selected, pan, scale])
  return (
    <>
      <div
        className={'viewport ' + (pan ? 'panning' : '')}
        ref={viewport}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files.length) {
            onDropFiles(Array.from(e.dataTransfer.files))
            return
          }
          const a = s.assets.find(
            (a) =>
              a.id === e.dataTransfer.getData('application/x-final-commit'),
          )
          const rect = stage.current?.container().getBoundingClientRect()
          if (a && rect) {
            const x = (e.clientX - rect.left) / scale,
              y = (e.clientY - rect.top) / scale
            add(a, x >= 0 && x <= w ? x : w / 2, y >= 0 && y <= h ? y : h / 2)
          }
        }}
        onPointerDown={(e) => {
          if (!pan) return
          const v = e.currentTarget
          v.setPointerCapture(e.pointerId)
          gesture.current = {
            x: e.clientX,
            y: e.clientY,
            left: v.scrollLeft,
            top: v.scrollTop,
          }
        }}
        onPointerMove={(e) => {
          const g = gesture.current
          if (g)
            e.currentTarget.scrollTo(
              g.left + g.x - e.clientX,
              g.top + g.y - e.clientY,
            )
        }}
        onPointerUp={() => (gesture.current = null)}
        onPointerCancel={() => (gesture.current = null)}
      >
        <div
          className="canvas-space"
          style={{
            minWidth: w * scale + pad * 2,
            minHeight: h * scale + pad * 2,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) select(null)
          }}
        >
          <div
            className="artboard"
            data-testid="artboard"
            aria-label="scrapbook artboard"
            style={{ width: w * scale, height: h * scale }}
          >
            <Stage
              ref={stage}
              width={w * scale}
              height={h * scale}
              scaleX={scale}
              scaleY={scale}
              onMouseDown={(e) => {
                if (e.target === e.target.getStage()) select(null)
              }}
              onTouchStart={(e) => {
                if (e.target === e.target.getStage()) select(null)
              }}
            >
              <Layer>
                <Rect
                  width={w}
                  height={h}
                  {...paperFill(s.doc.background, texture)}
                  listening={false}
                />
                {s.doc.pieces.map((p) => (
                  <Paper
                    key={p.id}
                    piece={p}
                    interactive={!pan}
                    onError={onError}
                  />
                ))}
                <Transformer
                  ref={tr}
                  ignoreStroke
                  flipEnabled={false}
                  keepRatio
                  centeredScaling={false}
                  padding={2}
                  resizeEnabled={!selected?.locked}
                  rotateEnabled={!selected?.locked}
                  enabledAnchors={[
                    'top-left',
                    'top-right',
                    'bottom-left',
                    'bottom-right',
                  ]}
                  rotateAnchorOffset={24}
                  anchorSize={box.w < 600 ? 14 : 10}
                  anchorCornerRadius={5}
                  anchorStyleFunc={(a) =>
                    a.hitStrokeWidth(box.w < 600 ? 30 : 12)
                  }
                  borderStroke="#766198"
                  anchorStroke="#766198"
                  anchorFill="#ffffff"
                  borderStrokeWidth={1.5}
                  boundBoxFunc={(old, next) =>
                    Math.abs(next.width) < 20 * scale ||
                    Math.abs(next.height) < 20 * scale ||
                    Math.abs(next.width) > 4800 * scale
                      ? old
                      : next
                  }
                />
              </Layer>
            </Stage>
            {!s.doc.pieces.length && (
              <button className="empty-board" onClick={onUpload}>
                <span>
                  <FilePlus2 size={26} />
                </span>
                <strong>start with a certificate</strong>
                <small>or add a photo or sticker from your library.</small>
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="workspace-bottom">
        <span className="page-count">
          01 <i>/</i> 01
        </span>
        <div className="zoom-controls">
          <IconButton
            label="select tool"
            aria-pressed={!pan}
            onClick={() => setPan(false)}
          >
            <Pointer />
          </IconButton>
          <IconButton
            label="pan tool"
            aria-pressed={pan}
            onClick={() => setPan(true)}
          >
            <Hand />
          </IconButton>
          <i />
          <IconButton
            label="zoom out"
            disabled={zoom <= 0.5}
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
          >
            <Minus />
          </IconButton>
          <span>{Math.round(zoom * 100)}%</span>
          <IconButton
            label="zoom in"
            disabled={zoom >= 3}
            onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
          >
            <Plus />
          </IconButton>
          <IconButton
            label="fit to canvas"
            onClick={() => {
              setZoom(1)
              setPan(false)
              viewport.current?.scrollTo(0, 0)
            }}
          >
            <Maximize />
          </IconButton>
        </div>
      </div>
    </>
  )
}
