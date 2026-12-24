import { useState } from 'react'
import { trackLines, type TrackId } from '../content'
import { shelf, studyFor } from '../study'
import { Sources } from '../Sources'
import { ShareButton, siteUrl, TrackSwitch } from '../ui'

export function Study({ track }: { track: TrackId }) {
  const [text, setText] = useState('')
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const lines = trackLines(track).map((line) => {
    const topics = line.stops.map((stop) => ({ stop, list: studyFor(stop.id) }))
    const hit = (s: string) => words.every((w) => s.toLowerCase().includes(w))
    return { line, topics: topics.filter(({ stop, list }) => hit(`${line.name} ${stop.title} ${list.map((x) => `${x.title} ${x.by}`).join(' ')}`)) }
  }).filter((x) => x.topics.length)

  return (
    <main className="page study">
      <TrackSwitch track={track} path="study/" />
      <h1 className="lesson-title">Study material</h1>
      <p className="lesson-idea">Hand-picked videos and notes for every topic. All free.</p>

      <h2 className="section-title">Free books and courses</h2>
      <ul className="shelf">
        {shelf[track].map((b) => (
          <li key={b.url}>
            <a href={b.url} target="_blank" rel="noopener noreferrer" style={{ '--line': b.color } as React.CSSProperties}><b>{b.title}</b><span>{b.about}</span></a>
          </li>
        ))}
      </ul>

      <h2 className="section-title">Topic by topic</h2>
      <input className="find" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Find a topic, for example U-Net" aria-label="Find a topic" />
      {lines.length === 0 && <p className="section-note" role="status">Nothing matches. Try a shorter word.</p>}
      {lines.map(({ line, topics }, i) => (
        // The key changes with the search so that results open by themselves.
        <details key={`${line.id}-${words.length > 0}`} className="study-line" open={words.length > 0 || i === 0} style={{ '--line': line.color } as React.CSSProperties}>
          <summary><b>{line.name}</b><span>{topics.length} {topics.length === 1 ? 'topic' : 'topics'}</span></summary>
          <ol>
            {topics.map(({ stop, list }) => (
              <li key={stop.id}>
                <h3>{stop.title}</h3>
                <Sources list={list} />
                <a className="study-play" href={`#/stop/${stop.id}`}>Play this stop</a>
              </li>
            ))}
          </ol>
        </details>
      ))}
      <div className="actions"><ShareButton label="Share this page" text={`Free videos and notes for ${track === 'ai' ? 'AI, ML and medical imaging' : 'DSA'}, topic by topic:\n${siteUrl()}#/study/${track}`} /></div>
      <p className="hint">These links open other sites. Their authors own the material. Found a dead link? <a href="https://github.com/Anurag-YadavIIH/gradient-express/issues">Tell us</a>.</p>
    </main>
  )
}
