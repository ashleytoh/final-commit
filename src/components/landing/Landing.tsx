import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  GitCommitHorizontal,
  Heart,
  MapPin,
  Play,
  Scan,
  ShieldCheck,
} from 'lucide-react'
import { Brand, Modal } from '../common'
export function Landing() {
  const [about, setAbout] = useState(false),
    [expanded, setExpanded] = useState(false)
  const dir = './assets/'
  return (
    <div className="landing">
      <header className="land-header">
        <div className="bar-inner">
          <Brand />
          <button className="about-link" onClick={() => setAbout(true)}>
            about the project <ArrowUpRight size={15} />
          </button>
        </div>
      </header>
      <main className="hero">
        <section className="hero-copy">
          <div className="eyebrow">
            <span className="commit-line">
              <GitCommitHorizontal size={26} />
            </span>{' '}
            first commit 2026
          </div>
          <h1>
            one last
            <br /> commit<span>.</span>
          </h1>
          <p className="hero-lede">
            a little space for the memories
            <br className="desktop-break" /> we made in milan.
          </p>
          <p className="hero-body">
            arrange your polaroids, stickers and souvenirs into a digital
            scrapbook of your own.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#personal">
              create my own <ArrowRight size={17} />
            </a>
            <a className="btn secondary" href="#demo">
              <Play size={14} /> try the demo
            </a>
          </div>
          <div className="event-location">
            <MapPin size={15} /> milano <b>·</b> 23–27 nov 2026
          </div>
        </section>
        <figure className="hero-preview">
          <div className="figure-head">
            <span>
              <span className="status-dot" /> scrapbook preview
            </span>
            <button
              className="cover-expand"
              aria-label="enlarge scrapbook preview"
              onClick={() => setExpanded(true)}
            >
              <Scan size={16} />
            </button>
          </div>
          <a
            href="#demo"
            className="cover-link"
            aria-label="explore the scrapbook demo"
          >
            <img
              src={dir + 'cover.webp'}
              srcSet={
                dir + 'cover-small.webp 840w, ' + dir + 'cover.webp 1440w'
              }
              sizes="(max-width: 760px) 94vw, 57vw"
              width="1440"
              height="1080"
              alt="scanned polaroids, dinner menu and holographic stickers arranged around a First Commit certificate"
              fetchPriority="high"
            />
          </a>
          <figcaption>
            <span className="figure-index">FIG. 01</span>
            <span>the milan collection</span>
            <a
              className="caption-open"
              href="#demo"
              aria-label="open this demo"
            >
              <ArrowUpRight size={16} />
            </a>
          </figcaption>
        </figure>
      </main>
      <footer className="land-footer">
        <div className="bar-inner">
          <span>
            <Heart size={15} /> made for committers, by a committer.
          </span>
          <span className="footer-note">unofficial community project</span>
        </div>
      </footer>
      {expanded && (
        <Modal
          title="the milan collection"
          wide
          onClose={() => setExpanded(false)}
        >
          <img
            className="expanded-cover"
            src={dir + 'cover.webp'}
            alt="the full scrapbook arrangement"
          />
        </Modal>
      )}
      {about && (
        <Modal title="about final commit." onClose={() => setAbout(false)}>
          <div className="prose">
            <BookOpen />
            <p>
              a digital version of the scrapbooks we made at First Commit 2026
              in milan. bring your own photos, arrange them with the event
              stickers, and export a keepsake.
            </p>
            <p>
              an unofficial community project, independent of Bending Spoons.
            </p>
            <p className="privacy">
              <ShieldCheck size={17} /> your photos stay on your device.
            </p>
          </div>
        </Modal>
      )}
    </div>
  )
}
