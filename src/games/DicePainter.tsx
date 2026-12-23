import { useCallback, useMemo, useRef, useState } from 'react'
import { gauss, hash, seeded } from '../random'
import type { GameProps } from './Play'
import { Canvas, Say, Slider } from './shared'

const N = 160 // the mask and the picture share this grid
const S = 2 // screen pixels per grid cell

/** A noisy greyscale scan with one irregular lesion. */
function makeScan(round: number, seed: number) {
  const rnd = seeded(seed)
  const base = [34, 22, 13][round]
  const cx = N / 2 + (rnd() - 0.5) * N * 0.4
  const cy = N / 2 + (rnd() - 0.5) * N * 0.4
  const waves = [2, 3, 4, 5].map((k) => ({ k, a: (rnd() * 0.32) / Math.sqrt(k), p: rnd() * 6.28 }))
  const truth = new Uint8Array(N * N)
  const pixels = new Uint8ClampedArray(N * N * 4)
  const contrast = [48, 38, 40][round]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x
    const t = Math.atan2(y - cy, x - cx)
    const r = base * (1 + waves.reduce((s, w) => s + w.a * Math.cos(w.k * t + w.p), 0))
    const d = Math.hypot(x - cx, y - cy)
    truth[i] = d <= r ? 1 : 0
    const body = Math.hypot((x - N / 2) / 76, (y - N / 2) / 72) < 1
    const texture = 9 * Math.sin(x / 9 + 2 * Math.sin(y / 14)) + 7 * Math.sin(y / 11)
    const soft = 1 / (1 + Math.exp((d - r) / 1.6))
    const v = body ? 92 + texture + contrast * soft + 13 * gauss(rnd) : 14 + 5 * gauss(rnd)
    pixels.set([v, v, v, 255], i * 4)
  }
  return { truth, image: new ImageData(pixels, N, N) }
}

export function scoreMask(mask: Uint8Array, truth: Uint8Array) {
  let tp = 0, fp = 0, fn = 0
  for (let i = 0; i < truth.length; i++) {
    if (mask[i] && truth[i]) tp++
    else if (mask[i]) fp++
    else if (truth[i]) fn++
  }
  const den = 2 * tp + fp + fn
  return { tp, fp, fn, dice: den ? (2 * tp) / den : 1, iou: den ? tp / (tp + fp + fn) : 1 }
}

export function DicePainter({ onEnd }: GameProps) {
  const [seed] = useState(() => hash(String(Math.random())))
  const [round, setRound] = useState(0)
  const [scores, setScores] = useState<number[]>([])
  const [brush, setBrush] = useState(9)
  const [erase, setErase] = useState(false)
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<ReturnType<typeof scoreMask>>()
  const mask = useRef(new Uint8Array(N * N))
  const last = useRef<[number, number]>([0, 0])
  const scan = useMemo(() => makeScan(round, seed + round), [round, seed])

  const paint = (sx: number, sy: number, first: boolean) => {
    if (result) return
    const x = sx / S, y = sy / S
    const [px, py] = first ? [x, y] : last.current
    const steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 2))
    for (let s = 1; s <= steps; s++) {
      const cx = px + ((x - px) * s) / steps, cy = py + ((y - py) * s) / steps
      for (let j = Math.floor(cy - brush); j <= cy + brush; j++) for (let i = Math.floor(cx - brush); i <= cx + brush; i++) {
        if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i - cx, j - cy) <= brush) mask.current[j * N + i] = erase ? 0 : 1
      }
    }
    last.current = [x, y]
    setVersion((v) => v + 1)
  }

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    const out = new ImageData(new Uint8ClampedArray(scan.image.data), N, N)
    const blend = (i: number, r: number, g: number, b: number, a: number) => {
      const d = out.data
      d[i * 4] = d[i * 4] * (1 - a) + r * a
      d[i * 4 + 1] = d[i * 4 + 1] * (1 - a) + g * a
      d[i * 4 + 2] = d[i * 4 + 2] * (1 - a) + b * a
    }
    for (let i = 0; i < N * N; i++) {
      const m = mask.current[i], t = scan.truth[i]
      if (!result) { if (m) blend(i, 255, 198, 26, 0.45) }
      else if (m && t) blend(i, 46, 190, 120, 0.55)
      else if (m) blend(i, 235, 60, 60, 0.6)
      else if (t) blend(i, 70, 140, 255, 0.7)
    }
    const off = new OffscreenCanvas(N, N)
    off.getContext('2d')!.putImageData(out, 0, 0)
    c.imageSmoothingEnabled = false
    c.drawImage(off, 0, 0, N * S, N * S)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan, result, version])

  const next = () => {
    if (round === 2) return onEnd((scores.reduce((a, b) => a + b, 0) / 3) * 100)
    mask.current = new Uint8Array(N * N)
    setErase(false)
    setBrush([9, 6, 4][round + 1])
    setResult(undefined)
    setRound(round + 1)
  }

  return (
    <>
      <p className="lesson-count">Scan {round + 1} of 3. Paint the brighter, irregular patch.</p>
      <Canvas size={N * S} draw={draw} onPaint={paint} label="Scan with a bright lesion. Paint over it with your finger or mouse." />
      {!result ? (
        <>
          <Slider label="Brush" value={brush} min={2} max={16} step={1} onChange={setBrush} />
          <div className="row">
            <button className="btn btn-quiet" aria-pressed={erase} onClick={() => setErase(!erase)}>{erase ? 'Erasing' : 'Erase'}</button>
            <button className="btn btn-main" disabled={!mask.current.some(Boolean)} onClick={() => {
              const r = scoreMask(mask.current, scan.truth)
              setResult(r)
              setScores([...scores, r.dice])
            }}>Measure Dice</button>
          </div>
        </>
      ) : (
        <>
          <Say tone={result.dice >= 0.8 ? 'good' : undefined}>Dice {result.dice.toFixed(2)}, IoU {result.iou.toFixed(2)}</Say>
          <ul className="legend">
            <li className="g">Right: {result.tp}</li><li className="r">Too much: {result.fp}</li><li className="b">Missed: {result.fn}</li>
          </ul>
          <button className="btn btn-main" onClick={next}>{round === 2 ? 'See score' : 'Next scan'}</button>
        </>
      )}
    </>
  )
}
