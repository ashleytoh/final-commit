import { useState } from 'react'
import {
  ChevronDown,
  Files,
  Layers3,
  LockKeyhole,
  Palette,
  Plus,
  Upload,
} from 'lucide-react'
import {
  add,
  background,
  fitComposition,
  ratio,
  select,
} from '../../store/editor'
import {
  categories,
  sizes,
  type Kind,
  type Ratio,
  type Session,
} from '../../types'
import { imageUrl } from '../../lib/drafts'
import { wood } from '../../lib/paper'
import { IconButton } from '../common'
export type Panel = 'assets' | 'layers' | 'paper'
export const papers = [
  ['warm paper', '#f8f7f5'],
  ['white', '#ffffff'],
  ['lavender', '#e9e3ef'],
  ['grey', '#dcdddf'],
  ['charcoal', '#35323b'],
  ['black wood', wood],
]
export function Library({
  s,
  tab,
  setTab,
  drawer,
  setDrawer,
  upload,
  filter,
  setFilter,
}: {
  s: Session
  tab: Panel
  setTab: (p: Panel) => void
  drawer: boolean
  setDrawer: (v: boolean) => void
  upload: (k: Kind) => void
  filter: Kind | 'all'
  setFilter: (k: Kind | 'all') => void
}) {
  const [custom, setCustom] = useState(
    s.doc.background === wood ? '#19181b' : s.doc.background,
  )
  return (
    <aside
      className={'library ' + (drawer ? 'drawer-open' : '')}
      aria-label="scrapbook library"
    >
      <div className="mobile-grip" />
      <div className="panel-tabs">
        {(
          [
            ['assets', Files],
            ['layers', Layers3],
            ['paper', Palette],
          ] as const
        ).map(([key, Icon]) => (
          <button
            aria-label={'show ' + key}
            aria-pressed={tab === key}
            key={key}
            onClick={() => {
              setTab(key)
              setDrawer(true)
            }}
          >
            <Icon size={16} />
            {key}
          </button>
        ))}
        <IconButton
          className="drawer-close"
          label="collapse drawer"
          onClick={() => setDrawer(false)}
        >
          <ChevronDown />
        </IconButton>
      </div>
      <div className="panel-body">
        {tab === 'assets' ? (
          <>
            <div className="panel-heading">
              <h2>asset library</h2>
              <span className="tiny-num">
                {String(s.assets.length).padStart(2, '0')}
              </span>
            </div>
            <button
              className="upload-btn"
              onClick={() => upload(filter === 'all' ? 'photo' : filter)}
            >
              <Upload size={17} /> upload files <Plus size={15} />
            </button>
            <div className="filters" aria-label="asset categories">
              {(
                [
                  'all',
                  'certificate',
                  'photo',
                  'sticker',
                  'memorabilia',
                ] as const
              ).map((k) => (
                <button
                  key={k}
                  aria-pressed={k === filter}
                  onClick={() => setFilter(k)}
                >
                  {k === 'all' ? 'all' : categories[k]}
                </button>
              ))}
            </div>
            {Object.entries(categories)
              .filter(([k]) => filter === 'all' || filter === k)
              .map(([k, name]) => {
                const entries = s.assets.filter((a) => a.kind === k)
                if (!entries.length && filter === 'all') return null
                return (
                  <section className="asset-group" key={k}>
                    <h3>
                      {name} <span>{entries.length}</span>
                    </h3>
                    <div className="tiles">
                      {entries.map((a) => (
                        <button
                          className="asset-tile"
                          key={a.id}
                          title={'add ' + a.name}
                          aria-label={'add ' + a.name}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/x-final-commit',
                              a.id,
                            )
                            e.dataTransfer.effectAllowed = 'copy'
                          }}
                          onClick={() => {
                            add(a)
                            setDrawer(false)
                          }}
                        >
                          <img
                            loading="lazy"
                            draggable={false}
                            src={imageUrl(a.thumb)}
                            alt=""
                          />
                          <small>{a.name}</small>
                        </button>
                      ))}
                    </div>
                    {!entries.length && (
                      <button
                        className="empty-category"
                        onClick={() => upload(k as Kind)}
                      >
                        upload {name} <Plus size={14} />
                      </button>
                    )}
                  </section>
                )
              })}
          </>
        ) : tab === 'layers' ? (
          <>
            <div className="panel-heading">
              <h2>layers</h2>
              <span className="tiny-num">{s.doc.pieces.length}</span>
            </div>
            <p className="panel-help">
              select a piece, even when it’s tucked behind another.
            </p>
            {[...s.doc.pieces].reverse().map((p) => {
              const a = s.assets.find((a) => a.id === p.assetId)
              return (
                a && (
                  <button
                    className="layer-row"
                    key={p.id}
                    aria-label={'select ' + a.name}
                    aria-pressed={s.selected === p.id}
                    onClick={() => {
                      select(p.id)
                      setDrawer(false)
                    }}
                  >
                    <img src={imageUrl(a.thumb)} alt="" />
                    <span>{a.name}</span>
                    {p.locked ? (
                      <LockKeyhole size={14} />
                    ) : (
                      <small>{p.z + 1}</small>
                    )}
                  </button>
                )
              )
            })}
            {!s.doc.pieces.length && (
              <p className="panel-help">
                your layers will appear here when you add a piece.
              </p>
            )}
          </>
        ) : (
          <>
            <div className="panel-heading">
              <h2>paper settings</h2>
            </div>
            <label className="field">
              page format
              <select
                value={s.doc.ratio}
                onChange={(e) => ratio(e.target.value as Ratio)}
              >
                {Object.keys(sizes).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <h3 className="mini-heading">background</h3>
            <div className="swatches">
              {papers.map(([name, color]) => (
                <button
                  key={color}
                  aria-label={name + ' background'}
                  aria-pressed={s.doc.background === color}
                  title={name}
                  style={
                    color === wood
                      ? {
                          backgroundImage: 'url(./assets/black-wood.webp)',
                          backgroundSize: 'cover',
                        }
                      : { backgroundColor: color }
                  }
                  onClick={() => {
                    background(color)
                    if (color !== wood) setCustom(color)
                  }}
                />
              ))}
            </div>
            <form
              className="color-form"
              onSubmit={(e) => {
                e.preventDefault()
                background(custom)
              }}
            >
              <label>
                custom colour{' '}
                <input
                  aria-label="custom background colour"
                  type="color"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                />
              </label>
              <button className="small-btn">apply</button>
            </form>
            <button
              className="small-btn"
              disabled={!s.doc.pieces.length}
              onClick={fitComposition}
            >
              fit pieces to page
            </button>
            <p className="panel-help">
              changing the format fits your composition proportionally into the
              new page.
            </p>
          </>
        )}
      </div>
    </aside>
  )
}
