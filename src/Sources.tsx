import type { Source } from './study'

/** One link per tile: a play sign for a video, a page for notes. Opens in a new tab. */
export function Sources({ list }: { list: Source[] }) {
  return (
    <ul className="sources">
      {list.map((s) => (
        <li key={s.url}>
          <a className={`source source-${s.kind}`} href={s.url} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
              {s.kind === 'video'
                ? <><rect className="source-shape" x="2" y="8" width="44" height="32" rx="7" /><path className="source-sign" d="M20 16.500v15l12.500-7.500z" /></>
                : <><path className="source-shape" d="M9 3h20l11 11v29a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path className="source-line" d="M29 3v11h11M14 23h20M14 30h20M14 37h12" /></>}
            </svg>
            <span><b>{s.title}</b><small>{s.kind === 'video' ? 'Watch' : 'Read'}: {s.by}</small></span>
          </a>
        </li>
      ))}
    </ul>
  )
}
