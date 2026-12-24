import { trackLines, tracks, trackStops, type Line, type TrackId } from '../content'
import { dailyKey, dueForReview, liveStreak, travelClass, useProgress, type Progress } from '../store'
import { Board, Stars, Train, TrackSwitch } from '../ui'

export function nextStop(p: Progress, track: TrackId, line?: Line) {
  return trackStops(track).find((s) => (!line || s.line === line) && !p.stars[s.stop.id])
}

/** First visit: pick a course. The switch at the top changes it at any time. */
export function Chooser() {
  return (
    <main className="page">
      <p className="platform-name">Gradient Express</p>
      <h1 className="lesson-title">What do you want to study?</h1>
      <p className="lesson-idea">Two separate courses. Take one or both, and switch at any time. Free, no sign-up.</p>
      <ul className="gates">
        {tracks.map((t) => (
          <li key={t.id}>
            <a className="board" href={`#/${t.id}`}>
              <b className="board-title">{t.name}</b>
              <span>{t.about}</span>
              <span className="board-small">{trackLines(t.id).length} lines, {trackStops(t.id).length} stops</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}

export function Home({ track }: { track: TrackId }) {
  const p = useProgress()
  const lines = trackLines(track)
  const stops = trackStops(track)
  // Continue on the line you used last, otherwise start with the first one.
  const lastDone = Object.keys(p.stars).findLast((id) => stops.some((s) => s.stop.id === id))
  const lastLine = stops.find((s) => s.stop.id === lastDone)?.line
  const next = (lastLine && nextStop(p, track, lastLine)) ?? nextStop(p, track) ?? stops[0]
  const visited = stops.filter((s) => p.stars[s.stop.id]).length
  const rank = travelClass(p.xp)
  const due = dueForReview(p, track).length
  const daily = p.daily[dailyKey(track)]
  const fresh = p.xp === 0

  return (
    <main className="page home">
      <TrackSwitch track={track} />
      <section className="platform" style={{ '--line': next.line.color } as React.CSSProperties}>
        <p className="platform-name">Gradient Express</p>
        <div className="signpost">
          <Board title={next.stop.title} small={`${next.line.name}, stop ${next.index + 1} of ${next.line.stops.length}`} />
        </div>
        <div className="track"><Train color={next.line.color} /></div>
        <div className="platform-floor">
          {fresh && <p className="lead">{tracks.find((t) => t.id === track)!.about}, one short stop at a time.</p>}
          <a className="btn btn-main" href={`#/stop/${next.stop.id}`}>{fresh ? 'Board the train' : 'Continue the journey'}</a>
        </div>
      </section>

      <section className="status" aria-label="Your progress">
        <div><b>{rank.name}</b><span>{rank.at ? `${rank.at - p.xp} points to ${rank.next}` : `${p.xp} points`}</span></div>
        <div><b>{liveStreak(p)} {liveStreak(p) === 1 ? 'day' : 'days'}</b><span>in a row</span></div>
        <div><b>{visited}/{stops.length}</b><span>stops visited</span></div>
      </section>

      <section className="today">
        <a href={`#/daily/${track}`} className="today-row">
          <span><b>Tatkal round</b><small>{daily ? `Done today: ${[...daily.marks].filter((m) => m === '1').length} of 5` : '5 questions, 3 minutes, same for everyone today'}</small></span>
          <span className="today-go">{daily ? 'See' : 'Play'}</span>
        </a>
        <a href={`#/study/${track}`} className="today-row">
          <span><b>Study material</b><small>Free videos and notes for every topic</small></span>
          <span className="today-go">Open</span>
        </a>
        <a href={`#/revise/${track}`} className="today-row">
          <span><b>Lost luggage</b><small>{due ? `${due} ${due === 1 ? 'question' : 'questions'} you missed, ready to collect` : 'Missed questions come back here'}</small></span>
          <span className="today-go">{due ? 'Collect' : 'Open'}</span>
        </a>
      </section>

      <section>
        <h2 className="section-title">Choose a line</h2>
        <p className="section-note">Every stop is open. Start wherever your next interview is.</p>
        <ul className="network">
          {lines.map((line) => {
            const done = line.stops.filter((s) => p.stars[s.id]).length
            return (
              <li key={line.id} style={{ '--line': line.color } as React.CSSProperties}>
                <a href={`#/line/${line.id}`}>
                  <span className="network-name"><b>{line.name}</b><span>{done}/{line.stops.length}</span></span>
                  <span className="network-about">{line.about}</span>
                  <span className="network-track" aria-hidden="true">
                    {line.stops.map((s) => <i key={s.id} className={p.stars[s.id] ? 'on' : ''} />)}
                    <i className={(p.exams[line.id] ?? 0) >= 7 ? 'end on' : 'end'} />
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}

export function LinePage({ line }: { line: Line }) {
  const p = useProgress()
  const next = nextStop(p, line.track, line)
  const best = p.exams[line.id]
  return (
    <main className="page" style={{ '--line': line.color } as React.CSSProperties}>
      <header className="line-head">
        <a className="line-back" href={`#/${line.track}`}>All lines</a>
        <h1>{line.name}</h1>
        <p>{line.about}</p>
      </header>
      <ol className="stops">
        {line.stops.map((s) => (
          <li key={s.id} className={p.stars[s.id] ? 'done' : next?.stop.id === s.id ? 'next' : ''}>
            <a href={`#/stop/${s.id}`}>
              <b>{s.title}</b>
              {p.stars[s.id] ? <Stars n={p.stars[s.id]} /> : next?.stop.id === s.id ? <span className="stop-next">Next stop</span> : null}
            </a>
          </li>
        ))}
        <li className={(best ?? 0) >= 7 ? 'terminus done' : 'terminus'}>
          <a href={`#/exam/${line.id}`}>
            <b>Ticket check</b>
            <span className="stop-next">{best === undefined ? '10 questions, notes closed' : `Best: ${best} of 10`}</span>
          </a>
        </li>
      </ol>
    </main>
  )
}
