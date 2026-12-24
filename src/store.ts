import { useSyncExternalStore } from 'react'
import { findQuestion, type TrackId } from './content'
import { empty, stamp, type Progress } from './progress'
export type { Progress } from './progress'

const KEY = 'gradient-express-v1'

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty, ...JSON.parse(raw) } : empty
  } catch {
    return empty
  }
}

let state = load()
const listeners = new Set<() => void>()

/** Replaces everything, for example after syncing with the account. */
export function replaceProgress(next: Progress) {
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode: keep playing without saving */ }
  listeners.forEach((l) => l())
}

export function update(change: (p: Progress) => Partial<Progress>) {
  replaceProgress(stamp(state, { ...state, ...change(state) }))
}

export function onProgress(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const getProgress = () => state

export function useProgress(): Progress {
  return useSyncExternalStore(onProgress, () => state)
}

export function dayKey(offset = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Each course has its own daily round. The AI key is the plain date, as in older saves. */
export const dailyKey = (track: TrackId, day = dayKey()) => (track === 'ai' ? day : `${day} ${track}`)

/** Call after any finished activity. */
export function earn(points: number) {
  update((p) => {
    const today = dayKey()
    const streak = p.lastDay === today ? p.streak : p.lastDay === dayKey(-1) ? p.streak + 1 : 1
    return { xp: p.xp + points, streak, lastDay: today }
  })
}

export const liveStreak = (p: Progress) => (p.lastDay === dayKey() || p.lastDay === dayKey(-1) ? p.streak : 0)

export function addToReview(id: string) {
  update((p) => ({ review: { ...p.review, [id]: { box: 0, due: dayKey() } } }))
}

const waits = [1, 3]
export function reviewed(id: string, right: boolean) {
  update((p) => {
    const review = { ...p.review }
    const box = right ? (review[id]?.box ?? 0) + 1 : 0
    if (box > waits.length) delete review[id]
    else review[id] = { box, due: right ? dayKey(waits[box - 1]) : dayKey() }
    return { review }
  })
}

export const inReview = (p: Progress, track: TrackId) => Object.keys(p.review).filter((id) => findQuestion(id)?.place.line.track === track)
export const dueForReview = (p: Progress, track: TrackId) => inReview(p, track).filter((id) => p.review[id].due <= dayKey())

const classes: Array<[number, string]> = [
  [0, 'General coach'], [300, 'Sleeper class'], [800, 'AC 3 tier'], [1600, 'AC 2 tier'], [3000, 'First class'], [5000, 'Loco pilot'],
]
export function travelClass(xp: number) {
  const i = classes.findLastIndex(([min]) => xp >= min)
  const next = classes[i + 1]
  return { name: classes[i][1], from: classes[i][0], next: next?.[1], at: next?.[0] }
}

/** Starts over. The new epoch makes the empty copy win over older ones on other devices. */
export const resetProgress = () => replaceProgress({ ...empty, owner: state.owner, track: state.track, profile: state.profile, epoch: Date.now() })
