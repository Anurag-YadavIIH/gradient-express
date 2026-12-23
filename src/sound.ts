import { getProgress } from './store'

let ctx: AudioContext | undefined

function tone(freq: number, start: number, length: number, type: OscillatorType = 'triangle', volume = 0.08) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const t = ctx.currentTime + start
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

export function play(name: 'right' | 'wrong' | 'horn' | 'tap') {
  if (!getProgress().sound) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    if (name === 'right') { tone(660, 0, 0.12); tone(880, 0.09, 0.2) }
    if (name === 'wrong') tone(196, 0, 0.25, 'sine', 0.1)
    if (name === 'tap') tone(520, 0, 0.05, 'sine', 0.04)
    if (name === 'horn') { for (const f of [311, 370, 466]) { tone(f, 0, 0.28, 'sawtooth', 0.025); tone(f, 0.36, 0.7, 'sawtooth', 0.025) } }
  } catch { /* sound is optional */ }
}
