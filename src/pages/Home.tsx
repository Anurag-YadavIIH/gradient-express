import { allStops, lines, type Line } from '../content'
import { dayKey, dueForReview, liveStreak, travelClass, useProgress, type Progress } from '../store'
import { Board, Stars, Train } from '../ui'

export function nextStop(p: Progress, line?: Line) {
  const stops = line ? allStops.filter((s) => s.line === line) : allStops
  return stops.find((s) => !p.stars[s.stop.id])
}

export function Home() {
  const p = useProgress()
  // Continue on the line you used last, otherwise start with the first one.
  const lastDone = Object.keys(p.stars).at(-1)
  const lastLine = allStops.find((s) => s.stop.id === lastDone)?.line
  const next = (lastLine && nextStop(p, lastLine)) ?? nextStop(p) ?? allStops[0]
  const rank = travelClass(p.xp)
  const due = dueForReview(p).length
  const daily = p.daily[dayKey()]
  const fresh = p.xp === 0

  return (
    <main className="page home">
      <section className="platform" style={{ '--line': next.line.color } as React.CSSProperties}>
        <p className="platform-name">Gradient Express</p>
        <div className="signpost">
          <Board hindi={next.line.hindi} title={next.stop.title} small={`${next.line.name}, stop ${next.index + 1} of ${next.line.stops.length}`} />
        </div>
        <div className="track"><Train color={next.line.color} /></div>
        <div className="platform-floor">
          {fresh && <p className="lead">Learn AI, maths, medical imaging and DSA one short stop at a time. Free, no sign-up.</p>}
          <a className="btn btn-main" href={`#/stop/${next.stop.id}`}>{fresh ? 'Board the train' : 'Continue the journey'}</a>
        </div>
      </section>

      <section className="status" aria-label="Your progress">
        <div><b>{rank.name}</b><span>{rank.at ? `${rank.at - p.xp} points to ${rank.next}` : `${p.xp} points`}</span></div>
        <div><b>{liveStreak(p)} {liveStreak(p) === 1 ? 'day' : 'days'}</b><span>in a row</span></div>
        <div><b>{Object.keys(p.stars).length}/{allStops.length}</b><span>stops visited</span></div>
      </section>

      <section className="today">
        <a href="#/daily" className="today-row">
          <span><b>Tatkal round</b><small>{daily ? `Done today: ${[...daily.marks].filter((m) => m === '1').length} of 5` : '5 questions, 3 minutes, same for everyone today'}</small></span>
          <span className="today-go">{daily ? 'See' : 'Play'}</span>
        </a>
        <a href="#/revise" className="today-row">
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
  const next = nextStop(p, line)
  const best = p.exams[line.id]
  return (
    <main className="page" style={{ '--line': line.color } as React.CSSProperties}>
      <header className="line-head">
        <a className="line-back" href="#/">All lines</a>
        <p lang="hi">{line.hindi}</p>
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
