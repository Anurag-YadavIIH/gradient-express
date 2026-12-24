import { useEffect, useState } from 'react'
import { Ask } from '../Ask'
import { Formula, Rich } from '../Rich'
import { Round, type Result } from '../Round'
import type { Place } from '../content'
import { Sources } from '../Sources'
import { studyFor } from '../study'
import { play } from '../sound'
import { earn, update, useProgress } from '../store'
import { Back, ShareButton, siteUrl, Stars } from '../ui'

type Step = 'learn' | 'quiz' | 'end'

export default function StopPage({ place }: { place: Place }) {
  const { line, stop, index } = place
  const [step, setStep] = useState<Step>('learn')
  const [result, setResult] = useState<Result>()
  const style = { '--line': line.color } as React.CSSProperties
  useEffect(() => { window.scrollTo(0, 0) }, [step])

  if (step === 'quiz') {
    return (
      <main className="page" style={style}>
        <button className="back" onClick={() => setStep('learn')}>Back to the lesson</button>
        <Round questions={stop.questions} color={line.color} mode="practice" cups={3} onEnd={(r) => {
          setResult(r)
          setStep('end')
          const right = r.marks.filter(Boolean).length
          if (r.finished) {
            const stars = Math.max(1, 3 - r.mistakes)
            update((p) => ({ stars: { ...p.stars, [stop.id]: Math.max(stars, p.stars[stop.id] ?? 0) } }))
            earn(right * 10 + stars * 10)
            play('horn')
          } else {
            earn(right * 5)
          }
        }} />
      </main>
    )
  }

  if (step === 'end' && result) return <End place={place} result={result} again={() => setStep('quiz')} relearn={() => setStep('learn')} />

  return (
    <main className="page lesson" style={style}>
      <Back to={`#/line/${line.id}`}>{line.name}</Back>
      <h1 className="lesson-title">{stop.title}</h1>
      <p className="lesson-count">Stop {index + 1} of {line.stops.length}</p>
      <p className="lesson-idea"><Rich text={stop.idea} /></p>
      <Formula>{stop.formula}</Formula>
      <Why key={stop.id} steps={stop.steps} />
      <h2>Worked example</h2>
      <p><Rich text={stop.example} /></p>
      <h2>Watch out</h2>
      <p className="lesson-watch"><Rich text={stop.watch} /></p>
      <h2>Videos and notes</h2>
      <Sources list={studyFor(stop.id)} />
      <Ask key={`ask-${stop.id}`} stop={stop.id} />
      <div className="dock"><button className="btn btn-main" onClick={() => setStep('quiz')}>Start the questions</button></div>
    </main>
  )
}

/** The derivation opens one line at a time, so you can guess the next line first. */
function Why({ steps }: { steps: string[] }) {
  const [shown, setShown] = useState(1)
  return (
    <>
      <h2>The maths behind it</h2>
      <ol className="why">
        {steps.slice(0, shown).map((s, i) => <li key={i}><Rich text={s} /></li>)}
      </ol>
      {shown < steps.length && (
        <div className="why-more">
          <button className="btn btn-quiet" onClick={() => setShown(shown + 1)}>Next step</button>
          <button className="link" onClick={() => setShown(steps.length)}>Show all {steps.length}</button>
        </div>
      )}
    </>
  )
}

function End({ place, result, again, relearn }: { place: Place; result: Result; again: () => void; relearn: () => void }) {
  const { line, stop, index } = place
  const p = useProgress()
  const [open, setOpen] = useState(false)
  const stars = Math.max(1, 3 - result.mistakes)
  const next = line.stops[index + 1]
  const style = { '--line': line.color } as React.CSSProperties

  if (!result.finished) {
    return (
      <main className="page" style={style}>
        <div className="ticket ticket-stop">
          <h1>Tea break</h1>
          <p>You are out of cups. The questions you missed are waiting in Lost luggage.</p>
        </div>
        <div className="actions">
          <button className="btn btn-main" onClick={relearn}>Read the lesson again</button>
          <button className="btn btn-quiet" onClick={again}>Try the questions again</button>
        </div>
      </main>
    )
  }

  return (
    <main className="page" style={style}>
      <div className="ticket">
        <p className="ticket-line">{line.name}</p>
        <h1>{stop.title}</h1>
        <Stars n={stars} size={34} />
        <p>{result.mistakes === 0 ? 'No mistakes.' : `${result.mistakes} ${result.mistakes === 1 ? 'mistake' : 'mistakes'}, all fixed.`}</p>
      </div>

      <section className="card">
        <h2>Say it aloud</h2>
        <p className="talk"><Rich text={stop.talk} /></p>
        {open
          ? <p className="talk-points"><Rich text={stop.talkPoints} /></p>
          : <button className="btn btn-quiet" onClick={() => setOpen(true)}>Compare with a good answer</button>}
        {!open && <p className="hint">Answer as if an interviewer asked you. Then compare.</p>}
      </section>

      <Ask stop={stop.id} />
      <NoteBox id={stop.id} />

      <div className="actions">
        {next
          ? <a className="btn btn-main" href={`#/stop/${next.id}`}>Next stop: {next.title}</a>
          : <a className="btn btn-main" href={`#/exam/${line.id}`}>Go to the ticket check</a>}
        <a className="btn btn-quiet" href={`#/${line.track}`}>Back to the map</a>
        <ShareButton label="Share" text={`I reached "${stop.title}" on Gradient Express (${'★'.repeat(p.stars[stop.id] ?? stars)}).\n${siteUrl()}`} />
      </div>
    </main>
  )
}

export function NoteBox({ id }: { id: string }) {
  const p = useProgress()
  return (
    <section className="card">
      <label className="note">
        <h2>Your note</h2>
        <textarea rows={4} value={p.notes[id] ?? ''} placeholder="The idea, the formula and one mistake to avoid, in your own words"
          onChange={(e) => update((s) => {
            const notes = { ...s.notes, [id]: e.target.value }
            if (!e.target.value.trim()) delete notes[id]
            return { notes }
          })} />
      </label>
      <p className="hint">Saved on this device. All your notes are under Me.</p>
    </section>
  )
}
