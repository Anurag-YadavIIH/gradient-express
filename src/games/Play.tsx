import { useState, type ComponentType } from 'react'
import { Rich } from '../Rich'
import { findStop, type TrackId } from '../content'
import { play } from '../sound'
import { earn, update, useProgress } from '../store'
import { Back, ShareButton, siteUrl, TrackSwitch } from '../ui'
import { BinaryHunt } from './BinaryHunt'
import { Brackets } from './Brackets'
import { DicePainter } from './DicePainter'
import { GradientRide } from './GradientRide'
import { KernelMatch } from './KernelMatch'
import { KMeans } from './KMeans'
import { Threshold } from './Threshold'
import { WindowHunt } from './WindowHunt'

export interface GameProps { onEnd: (score: number) => void }

interface Game { id: string; name: string; about: string; stop: string; lesson: string; View: ComponentType<GameProps> }

const games: Game[] = [
  { id: 'dice', name: 'Paint the lesion', about: 'Outline a lesion with your finger and get a real Dice score', stop: 'unet', View: DicePainter,
    lesson: 'Dice is $2|A\\cap B|/(|A|+|B|)$. Painting too much costs you as surely as painting too little. Small lesions lose points fastest.' },
  { id: 'window', name: 'Find it in the CT', about: 'Set window level and width until the hidden spot appears', stop: 'ct', View: WindowHunt,
    lesson: 'A window shows only $[L-W/2,\\ L+W/2]$. A narrow window around the tissue makes a difference of 30 HU visible. A wide one hides it.' },
  { id: 'threshold', name: 'Set the threshold', about: 'Trade missed patients against false alarms', stop: 'metrics', View: Threshold,
    lesson: 'One threshold cannot improve both sensitivity and specificity. Moving it only trades one for the other. The right place depends on what each error costs.' },
  { id: 'ride', name: 'Gradient ride', about: 'Pick a learning rate and roll into the valley', stop: 'optim', View: GradientRide,
    lesson: 'On a bowl with curvature $\\lambda$ each step multiplies the distance by $1-\\eta\\lambda$. Above $\\eta=2/\\lambda$ it grows and the ball flies off.' },
  { id: 'kernel', name: 'Which filter was it?', about: 'Look at a filtered picture and name the kernel', stop: 'filters', View: KernelMatch,
    lesson: 'If the weights add to 1, brightness stays. If they add to 0, flat areas go black and only changes remain. That is how you spot an edge filter.' },
  { id: 'kmeans', name: 'Place the centres', about: 'Drop k centres and watch k-means move them', stop: 'kmeans', View: KMeans,
    lesson: 'K-means never makes its own error worse, but it can stop at a poor answer. A good start matters, which is why k-means++ exists.' },
  { id: 'binary', name: 'Hunt the number', about: 'Find 1 in 1,000 with as few questions as you can', stop: 'bsearch', View: BinaryHunt,
    lesson: 'Asking in the middle halves what is left. $\\lceil\\log_2 1000\\rceil=10$ questions are always enough.' },
  { id: 'brackets', name: 'Push or pop', about: 'Be the stack: 45 seconds of brackets', stop: 'stack', View: Brackets,
    lesson: 'Only the top of the stack ever matters. An opener goes on, a matching closer takes it off, and anything else breaks the string.' },
]

export default function Play({ id, track }: { id: string; track: TrackId }) {
  const p = useProgress()
  const game = games.find((g) => g.id === id)
  if (game) return <GamePage key={id} game={game} />
  return (
    <main className="page">
      <TrackSwitch track={track} path="play/" />
      <h1 className="lesson-title">Labs</h1>
      <p className="lesson-idea">Small games. Each one is a real idea you can touch.</p>
      <ul className="labs">
        {games.filter((g) => findStop(g.stop)!.line.track === track).map((g) => (
          <li key={g.id} style={{ '--line': findStop(g.stop)!.line.color } as React.CSSProperties}>
            <a href={`#/play/${g.id}`}><b>{g.name}</b><span>{g.about}</span>{p.games[g.id] !== undefined && <em>Best {p.games[g.id]}</em>}</a>
          </li>
        ))}
      </ul>
    </main>
  )
}

function GamePage({ game }: { game: Game }) {
  const p = useProgress()
  const [round, setRound] = useState(0)
  const [score, setScore] = useState<number>()
  const place = findStop(game.stop)!
  const style = { '--line': place.line.color } as React.CSSProperties

  const end = (raw: number) => {
    const s = Math.max(0, Math.min(100, Math.round(raw)))
    setScore(s)
    update((x) => ({ games: { ...x.games, [game.id]: Math.max(s, x.games[game.id] ?? 0) } }))
    earn(Math.round(s / 2))
    if (s >= 60) play('horn')
    window.scrollTo(0, 0)
  }

  return (
    <main className="page game" style={style}>
      <Back to={`#/play/${place.line.track}`}>Labs</Back>
      <h1 className="lesson-title">{game.name}</h1>
      {score === undefined ? <game.View key={round} onEnd={end} /> : (
        <>
          <div className="ticket"><p className="ticket-line">{game.name}</p><h1>{score} of 100</h1><p>Your best: {p.games[game.id]}</p></div>
          <section className="card"><h2>What this teaches</h2><p><Rich text={game.lesson} /></p><a href={`#/stop/${place.stop.id}`}>Open the lesson: {place.stop.title}</a></section>
          <div className="actions">
            <button className="btn btn-main" onClick={() => { setScore(undefined); setRound(round + 1) }}>Play again</button>
            <a className="btn btn-quiet" href={`#/play/${place.line.track}`}>Other labs</a>
            <ShareButton label="Share" text={`I scored ${score}/100 in "${game.name}" on Gradient Express. Beat me:\n${siteUrl()}#/play/${game.id}`} />
          </div>
        </>
      )}
    </main>
  )
}
