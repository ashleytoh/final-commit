import { useState } from 'react'
import {
  AlignCenter,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  LockKeyhole,
  Minus,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  UnlockKeyhole,
  X,
} from 'lucide-react'
import {
  duplicate,
  remove,
  reorder,
  scalePiece,
  select,
  updatePiece,
} from '../../store/editor'
import { sizes, type Piece, type Ratio } from '../../types'
import { IconButton, Modal } from '../common'
export function ObjectTools({
  p,
  name,
  ratio,
}: {
  p: Piece
  name: string
  ratio: Ratio
}) {
  const [more, setMore] = useState(false)
  const lock = p.locked
  return (
    <>
      <div className="object-tools" aria-label="selected object controls">
        <span className="selected-name">{name}</span>
        <IconButton
          label="rotate 15 degrees"
          disabled={lock}
          onClick={() =>
            updatePiece(p.id, { rotation: (p.rotation + 15) % 360 })
          }
        >
          <RotateCw />
        </IconButton>
        <IconButton
          label="transform and layer order"
          onClick={() => setMore(true)}
        >
          <SlidersHorizontal />
        </IconButton>
        <IconButton label="duplicate selected" onClick={duplicate}>
          <Copy />
        </IconButton>
        <IconButton
          label={lock ? 'unlock selected' : 'lock selected'}
          onClick={() => updatePiece(p.id, { locked: !lock })}
        >
          {lock ? <LockKeyhole /> : <UnlockKeyhole />}
        </IconButton>
        <IconButton label="delete selected" disabled={lock} onClick={remove}>
          <Trash2 />
        </IconButton>
        <IconButton label="deselect" onClick={() => select(null)}>
          <X />
        </IconButton>
      </div>
      {more && (
        <Modal title="arrange piece" onClose={() => setMore(false)}>
          <p className="muted">
            {name}
            {lock ? ' · locked' : ''}
          </p>
          <fieldset disabled={lock} className="transform-fields">
            <legend>position</legend>
            <div className="control-row">
              {(
                [
                  ['left', -12, 0, ArrowLeft],
                  ['up', 0, -12, ArrowUp],
                  ['down', 0, 12, ArrowDown],
                  ['right', 12, 0, ArrowRight],
                ] as const
              ).map(([d, x, y, Icon]) => (
                <IconButton
                  label={'move ' + d}
                  key={d}
                  onClick={() => updatePiece(p.id, { x: p.x + x, y: p.y + y })}
                >
                  <Icon />
                </IconButton>
              ))}
              <button
                className="small-btn"
                onClick={() => {
                  const [w, h] = sizes[ratio]
                  updatePiece(p.id, { x: w / 2, y: h / 2 })
                }}
              >
                <AlignCenter size={15} /> centre on page
              </button>
            </div>
          </fieldset>
          <fieldset disabled={lock} className="transform-fields">
            <legend>size & rotation</legend>
            <div className="control-row">
              <IconButton
                label="shrink piece"
                onClick={() => scalePiece(p, 0.9)}
              >
                <Minus />
              </IconButton>
              <IconButton
                label="enlarge piece"
                onClick={() => scalePiece(p, 1.1)}
              >
                <Plus />
              </IconButton>
              <label className="angle">
                angle{' '}
                <input
                  aria-label="rotation angle"
                  type="number"
                  key={p.rotation}
                  defaultValue={Math.round(p.rotation)}
                  onBlur={(e) => {
                    const v = e.target.valueAsNumber
                    if (Number.isFinite(v) && v !== Math.round(p.rotation))
                      updatePiece(p.id, { rotation: v % 360 })
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                />
                °
              </label>
            </div>
          </fieldset>
          <fieldset disabled={lock} className="transform-fields">
            <legend>layer order</legend>
            <div className="order-grid">
              {(
                [
                  ['front', ArrowUpToLine],
                  ['forward', ArrowUp],
                  ['backward', ArrowDown],
                  ['back', ArrowDownToLine],
                ] as const
              ).map(([d, Icon]) => (
                <button
                  key={d}
                  className="small-btn"
                  onClick={() => reorder(d)}
                >
                  <Icon size={16} />
                  {d}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="modal-foot">
            <button className="btn primary" onClick={() => setMore(false)}>
              done
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
