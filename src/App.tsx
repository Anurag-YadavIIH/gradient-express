import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { findLine, findStop, isTrack, type TrackId } from './content'
import { useAccount } from './account'
import { Login, Privacy } from './pages/Login'
import { Chooser, Home, LinePage } from './pages/Home'
import { update, useProgress } from './store'
import { useRoute } from './ui'

const StopPage = lazy(() => import('./pages/Stop'))
const exams = () => import('./pages/Exams')
const Daily = lazy(() => exams().then((m) => ({ default: m.Daily })))
const Mock = lazy(() => exams().then((m) => ({ default: m.Mock })))
const Revise = lazy(() => exams().then((m) => ({ default: m.Revise })))
const LineExam = lazy(() => exams().then((m) => ({ default: m.LineExam })))
const Me = lazy(() => import('./pages/Me').then((m) => ({ default: m.Me })))
const Admin = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Admin })))
const Study = lazy(() => import('./pages/Study').then((m) => ({ default: m.Study })))
const Play = lazy(() => import('./games/Play'))

const tabs = [
  ['', 'Map', 'M6 8v6a4 4 0 0 0 4 4h4M6 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM16.500 20.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z'],
  ['study', 'Study', 'M12 6.500C10 5 7 4.500 3.500 4.500v14c3.500 0 6.500.500 8.500 2 2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500zM12 6.500v14'],
  ['daily', 'Exams', 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
  ['play', 'Labs', 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8'],
  ['revise', 'Revise', 'M5 8h14a1 1 0 0 1 1 1v10H4V9a1 1 0 0 1 1-1zM9 8V5h6v3M4 13h16'],
  ['me', 'Me', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7'],
]

/** The course an address belongs to, so that a shared link opens the right one. */
function routeTrack([page, id = '']: string[]): TrackId | undefined {
  if (isTrack(page)) return page
  if (isTrack(id)) return id
  if (page === 'line' || page === 'exam') return findLine(id)?.track
  if (page === 'stop') return findStop(id)?.line.track
}

function Screen({ route: [page = '', id = ''], track }: { route: string[]; track?: TrackId }) {
  if (page === 'line') { const l = findLine(id); if (l) return <LinePage line={l} /> }
  if (page === 'stop') { const s = findStop(id); if (s) return <StopPage key={id} place={s} /> }
  if (page === 'exam') { const l = findLine(id); if (l) return <LineExam key={id} line={l} /> }
  if (page === 'study') return <Study track={track ?? 'ai'} />
  if (page === 'daily') return <Daily track={track ?? 'ai'} />
  if (page === 'mock') return <Mock track={track ?? 'ai'} />
  if (page === 'play') return <Play id={id} track={track ?? 'ai'} />
  if (page === 'revise') return <Revise track={track ?? 'ai'} />
  if (page === 'me') return <Me />
  if (page === 'admin') return <Admin />
  return track ? <Home track={track} /> : <Chooser />
}

/** Also catches a page file that is gone because a newer version was published. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="page">
        <h1 className="lesson-title">This page did not load</h1>
        <p className="lesson-idea">Your progress is safe. Reload to get the newest version.</p>
        <div className="actions"><button className="btn btn-main" onClick={() => location.reload()}>Reload</button></div>
      </main>
    )
  }
}

export function App() {
  const route = useRoute()
  const { status } = useAccount()
  const saved = useProgress().track
  const here = routeTrack(route)
  useEffect(() => { if (here && here !== saved) update(() => ({ track: here })) }, [here, saved])
  if (route[0] === 'privacy') return <Privacy />
  if (status === 'loading') return <main className="page"><p className="hint" role="status">Loading</p></main>
  if (status === 'out') return <Login />
  const tab = { mock: 'daily', line: '', stop: '', exam: '', ai: '', dsa: '', admin: 'me' }[route[0]] ?? route[0] ?? ''
  return (
    <>
      <nav className="tabs" aria-label="Main">
        <a className="brand" href="#/">Gradient Express</a>
        {tabs.map(([path, name, icon]) => (
          <a key={path} href={`#/${path}`} aria-current={tab === path ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {name}
          </a>
        ))}
      </nav>
      <Guard key={route.join('/')}>
        <Suspense fallback={<main className="page"><p className="hint">Loading</p></main>}><Screen route={route} track={here ?? saved} /></Suspense>
      </Guard>
    </>
  )
}
