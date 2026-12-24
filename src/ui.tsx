import { useEffect, useState, type ReactNode } from 'react'
import { tracks, type TrackId } from './content'

export function useRoute(): string[] {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const change = () => { setRoute(read()); window.scrollTo(0, 0) }
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  return route
}

export const go = (path: string) => { location.hash = path }

export function Back({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className="back" href={to}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {children}
    </a>
  )
}

/** Two courses side by side. `path` keeps you on the same screen, for example "daily/". */
export function TrackSwitch({ track, path = '' }: { track: TrackId; path?: string }) {
  return (
    <nav className="switcher" aria-label="Course">
      {tracks.map((t) => <a key={t.id} href={`#/${path}${t.id}`} aria-current={t.id === track ? 'page' : undefined}>{t.name}</a>)}
    </nav>
  )
}

/** A clay chai cup. Three of them are your chances in a round. */
export function Cup({ full }: { full: boolean }) {
  return (
    <svg className={full ? 'cup' : 'cup cup-empty'} viewBox="0 0 24 26" width="22" height="24" aria-hidden="true">
      {full && <path d="M9 1.5c-1.2 1.6 1.2 2.4 0 4M14 1.5c-1.2 1.6 1.2 2.4 0 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
      <path className="cup-body" d="M4 8h16l-2.4 15.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8z" />
    </svg>
  )
}

export function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} className={i <= n ? 'star on' : 'star'} aria-hidden="true">
          <path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.5l-6 3.3 1.3-6.7-5-4.6 6.8-.8z" />
        </svg>
      ))}
    </span>
  )
}

export function Train({ color, coaches = 2 }: { color: string; coaches?: number }) {
  const w = 96 + coaches * 92
  return (
    <svg className="train" viewBox={`0 0 ${w} 44`} height="44" width={w} aria-hidden="true">
      {Array.from({ length: coaches }, (_, i) => (
        <g key={i} transform={`translate(${i * 92} 0)`}>
          <rect x="2" y="8" width="86" height="26" rx="3" fill={color} />
          <rect x="2" y="26" width="86" height="3" fill="#ffc61a" />
          {[10, 26, 42, 58, 74].map((x) => <rect key={x} x={x} y="13" width="10" height="8" rx="1.5" fill="#fff" />)}
          <rect x="86" y="28" width="8" height="3" fill="#16130c" />
          {[16, 28, 62, 74].map((x) => <circle key={x} cx={x} cy="37" r="5" fill="#16130c" stroke="#8b93a3" strokeWidth="1.5" />)}
        </g>
      ))}
      <g transform={`translate(${coaches * 92} 0)`}>
        <path d="M2 34V11a3 3 0 0 1 3-3h58c14 0 24 9 27 20l1 6z" fill="#ffc61a" />
        <path d="M60 12h4c9 0 15 5 18 11H60z" fill="#16130c" />
        <rect x="8" y="13" width="44" height="6" fill={color} />
        <path d="M18 8l8-6 8 6" fill="none" stroke="#16130c" strokeWidth="1.6" />
        <rect x="2" y="30" width="89" height="4" fill="#16130c" />
        {[16, 30, 62, 76].map((x) => <circle key={x} cx={x} cy="37" r="5.5" fill="#16130c" stroke="#8b93a3" strokeWidth="1.5" />)}
      </g>
    </svg>
  )
}

/** The yellow name board you see on a railway platform. */
export function Board({ small, title, hindi, children }: { small: string; title: string; hindi: string; children?: ReactNode }) {
  return (
    <div className="board">
      <p className="board-hindi" lang="hi">{hindi}</p>
      <h1 className="board-title">{title}</h1>
      <p className="board-small">{small}</p>
      {children}
    </div>
  )
}

export async function share(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text })
      return 'shared'
    }
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}

export function ShareButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState('')
  return (
    <>
      <button className="btn btn-quiet" onClick={async () => {
        const r = await share(text)
        setState(r === 'copied' ? 'Copied. Paste it anywhere.' : '')
      }}>{label}</button>
      <span className="hint" role="status">{state}</span>
    </>
  )
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const siteUrl = () => location.origin + location.pathname
