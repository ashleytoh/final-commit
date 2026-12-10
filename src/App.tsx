import { lazy, Suspense, useEffect, useState } from 'react'
import { Landing } from './components/landing/Landing'
import { collection, type Collection } from './data/collection'
import type { Mode } from './types'
const Editor = lazy(() => import('./components/editor/Editor'))
function route(): Mode | null {
  const h = location.hash.slice(1)
  return h === 'demo' || h === 'personal' ? h : null
}
export default function App() {
  const [mode, setMode] = useState(route),
    [catalog, setCatalog] = useState<Collection>(),
    [error, setError] = useState('')
  useEffect(() => {
    collection()
      .then(setCatalog)
      .catch((e) => setError(e.message))
    const cb = () => {
      setMode(route())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', cb)
    return () => window.removeEventListener('hashchange', cb)
  }, [])
  if (!mode) return <Landing />
  if (error)
    return (
      <main className="loading">
        {error}{' '}
        <button className="btn" onClick={() => location.reload()}>
          retry
        </button>
      </main>
    )
  if (!catalog)
    return (
      <div role="status" className="loading">
        opening the collection…
      </div>
    )
  return (
    <Suspense fallback={<div className="loading">opening your workspace…</div>}>
      <Editor mode={mode} catalog={catalog} />
    </Suspense>
  )
}
