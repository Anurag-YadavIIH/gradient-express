import { useSyncExternalStore } from 'react'
import { findQuestion, type TrackId } from './content'

/** Progress lives only in this browser. There is no account and none of it is sent anywhere. */
export interface Progress {
  xp: number
  stars: Record<string, number>
  exams: Record<string, number>
  games: Record<string, number>
  daily: Record<string, { marks: string; seconds: number }>
  /** Wrong answers waiting for revision: box 0 to 2, due as a day string. */
  review: Record<string, { box: number; due: string }>
  notes: Record<string, string>
  streak: number
  lastDay: string
  bestCombo: number
  sound: boolean
  /** The course opened last. Not set until the player chooses one. */
  track?: TrackId
}

const KEY = 'gradient-express-v1'
const empty: Progress = {
  xp: 0, stars: {}, exams: {}, games: {}, daily: {}, review: {}, notes: {},
  streak: 0, lastDay: '', bestCombo: 0, sound: true,
}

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

export function update(change: (p: Progress) => Partial<Progress>) {
  state = { ...state, ...change(state) }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode: keep playing without saving */ }
  listeners.forEach((l) => l())
}

export const getProgress = () => state

export function useProgress(): Progress {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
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

export function resetProgress() {
  state = { ...empty }
  try { localStorage.removeItem(KEY) } catch { /* nothing to remove */ }
  listeners.forEach((l) => l())
}
