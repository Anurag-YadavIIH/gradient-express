import { useMemo, useState } from 'react'
import { Rich } from '../Rich'
import { Round, type Result } from '../Round'
import { findQuestion, trackQuestions, type Line, type TrackId } from '../content'
import type { Question } from '../parse'
import { hash, seeded, shuffle } from '../random'
import { play } from '../sound'
import { dailyKey, dayKey, dueForReview, earn, inReview, reviewed, update, useProgress } from '../store'
import { Back, clock, ShareButton, siteUrl, TrackSwitch } from '../ui'

/** Lists every question of an exam with the right answer. */
function Marked({ questions, result }: { questions: Question[]; result: Result }) {
  return (
    <ol className="marked">
      {questions.map((q, i) => {
        const right = result.marks[i]
        const place = findQuestion(q.id)?.place
        return (
          <li key={q.id} className={right ? 'ok' : 'no'}>
            <p><b><Rich text={q.prompt} /></b></p>
            {!right && (
              q.kind === 'order'
                ? <pre className="code">{q.lines.join('\n')}</pre>
                : <p className="marked-answer">{q.kind === 'choice' ? <Rich text={q.right} /> : q.answer}</p>
            )}
            {!right && <p><Rich text={q.why} /></p>}
            {!right && place && <a href={`#/stop/${place.stop.id}`}>Open the lesson: {place.stop.title}</a>}
          </li>
        )
      })}
    </ol>
  )
}

export function LineExam({ line }: { line: Line }) {
  const [round, setRound] = useState(0)
  return <Exam key={round} title="Ticket check" about={`10 questions from ${line.name}. Notes closed, no feedback until the end. You pass with 7.`}
    back={`#/line/${line.id}`} backLabel={line.name} color={line.color} pass={7} limit={900}
    pick={() => shuffle(line.stops.flatMap((s) => s.questions)).slice(0, 10)}
    save={(n) => update((p) => ({ exams: { ...p.exams, [line.id]: Math.max(n, p.exams[line.id] ?? 0) } }))}
    again={() => setRound(round + 1)} />
}

const mocks = {
  ai: { key: 'mock', about: '20 questions from all eight AI and ML lines' },
  dsa: { key: 'mock-dsa', about: '20 questions from both DSA lines' },
}

export function Mock({ track }: { track: TrackId }) {
  const { key, about } = mocks[track]
  const [round, setRound] = useState(0)
  return <Exam key={round} title="Full mock" about={`${about} in 30 minutes. Notes closed, no feedback until the end. You pass with 14.`}
    back={`#/daily/${track}`} backLabel="Exams" color="#1b2a4a" pass={14} limit={1800}
    pick={() => shuffle(trackQuestions(track)).slice(0, 20).map((x) => x.q)}
    save={(n) => update((p) => ({ exams: { ...p.exams, [key]: Math.max(n, p.exams[key] ?? 0) } }))}
    again={() => setRound(round + 1)} />
}

function Exam({ title, about, back, backLabel, color, pass, limit, pick, save, again }: {
  title: string; about: string; back: string; backLabel: string; color: string; pass: number; limit: number
  pick: () => Question[]; save: (right: number) => void; again: () => void
}) {
  const [questions] = useState(pick)
  const [started, setStarted] = useState(false)
  const [result, setResult] = useState<Result>()
  const style = { '--line': color } as React.CSSProperties
  const right = result?.marks.filter(Boolean).length ?? 0

  return (
    <main className="page" style={style}>
      {!(started && !result) && <Back to={back}>{backLabel}</Back>}
      {!started && (
        <>
          <h1 className="lesson-title">{title}</h1>
          <p className="lesson-idea">{about}</p>
          <div className="actions"><button className="btn btn-main" onClick={() => setStarted(true)}>Start</button></div>
        </>
      )}
      {started && !result && (
        <Round questions={questions} color={color} mode="exam" limit={limit} onEnd={(r) => {
          const n = r.marks.filter(Boolean).length
          setResult(r)
          save(n)
          earn(n * 10 + (n >= pass ? 50 : 0))
          if (n >= pass) play('horn')
          window.scrollTo(0, 0)
        }} />
      )}
      {result && (
        <>
          <div className={right >= pass ? 'ticket' : 'ticket ticket-stop'}>
            <p className="ticket-line">{title}</p>
            <h1>{right} of {questions.length}</h1>
            <p>{right >= pass ? 'Valid ticket. You passed.' : `You need ${pass} to pass.`} Time {clock(result.seconds)}.</p>
          </div>
          <div className="actions">
            <button className="btn btn-main" onClick={again}>Take a new one</button>
            <a className="btn btn-quiet" href="#/revise">Go to Lost luggage</a>
          </div>
          <h2 className="section-title">Your answers</h2>
          <Marked questions={questions} result={result} />
        </>
      )}
    </main>
  )
}

function dailyQuestions(track: TrackId, day: string): Question[] {
  const rnd = seeded(hash(`gradient-express ${dailyKey(track, day)}`))
  const quick = trackQuestions(track).filter((x) => x.q.kind !== 'order')
  const out: Question[] = []
  const seen = new Set<string>()
  // Five different lines for AI and ML. DSA has two lines, so five different stops.
  for (const { q, place } of shuffle(quick, rnd)) {
    const from = track === 'ai' ? place.line.id : place.stop.id
    if (seen.has(from)) continue
    seen.add(from)
    out.push(q)
    if (out.length === 5) break
  }
  return out
}

export function Daily({ track }: { track: TrackId }) {
  const p = useProgress()
  const today = dayKey()
  const key = dailyKey(track, today)
  const mock = p.exams[mocks[track].key]
  const questions = useMemo(() => dailyQuestions(track, today), [track, today])
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState<Result>()
  const saved = p.daily[key]

  if (playing) {
    return (
      <main className="page">
        <Round questions={questions} color="#c1121f" mode="exam" limit={180} onEnd={(r) => {
          const marks = questions.map((_, i) => (r.marks[i] ? '1' : '0')).join('')
          update((s) => ({ daily: { ...s.daily, [key]: { marks, seconds: Math.round(r.seconds) } } }))
          earn(r.marks.filter(Boolean).length * 15)
          setResult(r)
          setPlaying(false)
          play('horn')
          window.scrollTo(0, 0)
        }} />
      </main>
    )
  }

  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })
  const n = saved ? [...saved.marks].filter((m) => m === '1').length : 0
  return (
    <main className="page">
      <TrackSwitch track={track} path="daily/" />
      <h1 className="lesson-title">Tatkal round</h1>
      {!saved ? (
        <>
          <p className="lesson-idea">5 questions from 5 different {track === 'ai' ? 'lines' : 'DSA topics'}. You have 3 minutes. Everyone gets the same questions on {date}, and you play once a day.</p>
          <div className="actions"><button className="btn btn-main" onClick={() => setPlaying(true)}>Start the clock</button></div>
        </>
      ) : (
        <>
          <div className="ticket">
            <p className="ticket-line">{date}</p>
            <h1>{n} of 5</h1>
            <p className="squares" role="img" aria-label={`${n} of 5 right`}>{[...saved.marks].map((m, i) => <i key={i} className={m === '1' ? 'on' : ''} />)}</p>
            <p>Time {clock(saved.seconds)}. The next round leaves at midnight.</p>
          </div>
          <div className="actions">
            <ShareButton label="Share your result" text={`Gradient Express, ${track === 'ai' ? 'AI and ML' : 'DSA'} Tatkal round, ${date}\n${[...saved.marks].map((m) => (m === '1' ? '🟩' : '🟥')).join('')} ${n}/5 in ${clock(saved.seconds)}\n${siteUrl()}#/daily/${track}`} />
          </div>
          {result && <><h2 className="section-title">Your answers</h2><Marked questions={questions} result={result} /></>}
        </>
      )}

      <section className="today">
        <a className="today-row" href={`#/mock/${track}`}>
          <span><b>Full mock</b><small>{mock === undefined ? `${mocks[track].about}, 30 minutes` : `Best so far: ${mock} of 20`}</small></span>
          <span className="today-go">Open</span>
        </a>
      </section>
    </main>
  )
}

export function Revise({ track }: { track: TrackId }) {
  const p = useProgress()
  const [batch, setBatch] = useState<Question[]>()
  const [last, setLast] = useState<number>()
  const due = dueForReview(p, track)
  const later = inReview(p, track).length - due.length

  if (batch) {
    return (
      <main className="page">
        <Round questions={batch} color="#7a4a1e" mode="practice" onAnswer={(q, right) => reviewed(q.id, right)} onEnd={(r) => {
          const n = r.marks.filter(Boolean).length
          earn(n * 8)
          setLast(n)
          setBatch(undefined)
          window.scrollTo(0, 0)
        }} />
      </main>
    )
  }
  return (
    <main className="page">
      <TrackSwitch track={track} path="revise/" />
      <h1 className="lesson-title">Lost luggage</h1>
      {last !== undefined && <p className="lesson-idea">You collected {last} {last === 1 ? 'question' : 'questions'}.</p>}
      <p className="lesson-idea">
        {due.length
          ? `${due.length} ${due.length === 1 ? 'question is' : 'questions are'} waiting. Get each one right three times, 1 and 3 days apart, and it is yours for good.`
          : later ? `Nothing to collect today. ${later} will come back in the next few days.` : 'Nothing here yet. Every question you miss is kept for you and comes back at the right time.'}
      </p>
      <div className="actions">
        {due.length
          ? <button className="btn btn-main" onClick={() => setBatch(due.map((id) => findQuestion(id)?.q).filter((q): q is Question => !!q).slice(0, 10))}>Collect {Math.min(10, due.length)} now</button>
          : <a className="btn btn-main" href={`#/${track}`}>Back to the map</a>}
      </div>
    </main>
  )
}
