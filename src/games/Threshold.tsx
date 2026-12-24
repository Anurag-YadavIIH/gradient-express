import { useCallback, useMemo, useState } from 'react'
import { gauss, hash, seeded } from '../random'
import type { GameProps } from './Play'
import { Canvas, Say, Slider } from './shared'

const tasks = [
  { text: 'Screening: find at least 90% of the sick people. Raise as few false alarms as you can.', sick: 200, well: 800, gap: 0.24,
    value: (r: Rates) => (r.se >= 0.9 ? r.sp : r.se - 0.9), good: 'sensitivity at least 90%' },
  { text: 'Before surgery: at least 95% of healthy people must be left alone. Find as many sick people as you can.', sick: 300, well: 700, gap: 0.22,
    value: (r: Rates) => (r.sp >= 0.95 ? r.se : r.sp - 0.95), good: 'specificity at least 95%' },
  { text: 'A missed case costs 10 times as much as a false alarm. Make the total cost as low as you can.', sick: 100, well: 900, gap: 0.26,
    value: (r: Rates) => -(10 * r.fn + r.fp) / 1000, good: 'lowest total cost' },
]

interface Rates { tp: number; fn: number; fp: number; tn: number; se: number; sp: number }

function rates(sick: number[], well: number[], t: number): Rates {
  const tp = sick.filter((s) => s >= t).length
  const fp = well.filter((s) => s >= t).length
  return { tp, fn: sick.length - tp, fp, tn: well.length - fp, se: tp / sick.length, sp: 1 - fp / well.length }
}

const W = 400, H = 220

export function Threshold({ onEnd }: GameProps) {
  const [seed] = useState(() => hash(String(Math.random())))
  const [round, setRound] = useState(0)
  const [t, setT] = useState(0.5)
  const [points, setPoints] = useState(0)
  const [locked, setLocked] = useState<number>()
  const task = tasks[round]
  const data = useMemo(() => {
    const rnd = seeded(seed + round)
    const draw = (n: number, m: number) => Array.from({ length: n }, () => Math.max(0.01, Math.min(0.99, m + 0.12 * gauss(rnd))))
    return { sick: draw(task.sick, 0.5 + task.gap / 2 + 0.03), well: draw(task.well, 0.5 - task.gap / 2) }
  }, [round, seed, task])
  const now = rates(data.sick, data.well, t)
  const best = useMemo(() => {
    let b = { t: 0, v: -Infinity }
    for (let i = 0; i <= 100; i++) { const v = task.value(rates(data.sick, data.well, i / 100)); if (v > b.v) b = { t: i / 100, v } }
    return b.t
  }, [data, task])

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    c.fillStyle = '#0f1a33'; c.fillRect(0, 0, W, H)
    const bins = 40
    const count = (d: number[]) => { const b = Array(bins).fill(0); d.forEach((v) => b[Math.min(bins - 1, Math.floor(v * bins))]++); return b as number[] }
    const well = count(data.well), sick = count(data.sick)
    const top = Math.max(...well, ...sick)
    const bar = (b: number[], color: string) => { c.fillStyle = color; b.forEach((n, i) => { const h = (n / top) * (H - 34); c.fillRect((i * W) / bins + 0.5, H - 20 - h, W / bins - 1, h) }) }
    c.globalAlpha = 0.85; bar(well, '#6fa8ff'); c.globalAlpha = 0.75; bar(sick, '#ff8a5c'); c.globalAlpha = 1
    const line = (v: number, color: string) => { c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.moveTo(v * W, 6); c.lineTo(v * W, H - 20); c.stroke() }
    if (locked !== undefined) line(best, '#2ebe78')
    line(t, '#ffd6bf')
    c.fillStyle = '#c9d4ea'; c.font = '600 13px Hind, sans-serif'; c.textAlign = 'left'; c.fillText('Score 0', 6, H - 5); c.textAlign = 'right'; c.fillText('Score 1', W - 6, H - 5)
  }, [data, t, best, locked])

  const lock = () => {
    const vb = task.value(rates(data.sick, data.well, best)), v = task.value(now), v0 = task.value(rates(data.sick, data.well, 0.99))
    const met = round === 2 || v >= 0
    const got = !met ? Math.max(0, 0.4 + v * 4) : round === 2 ? Math.max(0, Math.min(1, (v - v0) / (vb - v0))) ** 2 : 0.6 + 0.4 * (v / vb) ** 2
    setLocked(got)
    setPoints(points + got)
  }

  return (
    <>
      <p className="lesson-count">Task {round + 1} of 3. {task.text}</p>
      <Canvas size={W} height={H} draw={draw} label="Histogram of model scores for healthy (blue) and sick (orange) people" />
      <ul className="legend"><li className="b">Healthy</li><li className="o">Sick</li></ul>
      <Slider label="Call it sick above" value={t} min={0} max={1} step={0.01} onChange={(v) => locked === undefined && setT(v)} show={t.toFixed(2)} />
      <table className="counts">
        <tbody>
          <tr><th scope="row">Sick people found</th><td>{now.tp} of {data.sick.length}</td><td>{(now.se * 100).toFixed(0)}%</td></tr>
          <tr><th scope="row">Healthy people left alone</th><td>{now.tn} of {data.well.length}</td><td>{(now.sp * 100).toFixed(0)}%</td></tr>
          {round === 2 && <tr><th scope="row">Total cost</th><td>10 × {now.fn} + {now.fp}</td><td>{10 * now.fn + now.fp}</td></tr>}
        </tbody>
      </table>
      {locked === undefined
        ? <button className="btn btn-main" onClick={lock}>Lock it in</button>
        : <>
            <Say tone={locked > 0.9 ? 'good' : undefined}>{Math.round(locked * 100)} of 100. The best threshold for "{task.good}" is {best.toFixed(2)}, the green line.</Say>
            <button className="btn btn-main" onClick={() => {
              if (round === 2) return onEnd((points / 3) * 100)
              setRound(round + 1); setT(0.5); setLocked(undefined)
            }}>{round === 2 ? 'See score' : 'Next task'}</button>
          </>}
    </>
  )
}
