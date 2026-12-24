import type { TrackId } from './content'

export interface Progress {
  xp: number
  stars: Record<string, number>
  exams: Record<string, number>
  games: Record<string, number>
  daily: Record<string, { marks: string; seconds: number }>
  /** Wrong answers waiting for revision: box 0 to 2, due as a day string. */
  review: Record<string, { box: number; due: string }>
  notes: Record<string, string>
  profile: { name?: string; goal?: string }
  streak: number
  lastDay: string
  bestCombo: number
  sound: boolean
  /** The course opened last. Not set until the player chooses one. */
  track?: TrackId
  /** When a note, a review item or the profile last changed, so that two devices can be merged. */
  changed: Record<string, number>
  /** Goes up each time the player starts over. */
  epoch: number
  /** The account this copy belongs to. */
  owner?: string
}

export const empty: Progress = {
  xp: 0, stars: {}, exams: {}, games: {}, daily: {}, review: {}, notes: {}, profile: {},
  streak: 0, lastDay: '', bestCombo: 0, sound: true, changed: {}, epoch: 0,
}

/** Remembers when each note and review item changed, also when it was removed. */
export function stamp(before: Progress, after: Progress, now = Date.now()): Progress {
  const changed = { ...after.changed }
  let any = false
  for (const part of ['notes', 'review'] as const) {
    if (before[part] === after[part]) continue
    for (const id of new Set([...Object.keys(before[part]), ...Object.keys(after[part])])) {
      if (before[part][id] !== after[part][id]) { changed[`${part}/${id}`] = now; any = true }
    }
  }
  if (before.profile !== after.profile) { changed.profile = now; any = true }
  return any ? { ...after, changed } : after
}

const best = (a: Record<string, number>, b: Record<string, number>) => {
  const out = { ...a }
  for (const k in b) out[k] = Math.max(b[k], out[k] ?? 0)
  return out
}

/** Joins two copies of the same player's progress. Nothing earned on either device is lost. */
export function merge(a: Progress, b: Progress): Progress {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b
  const newer = (key: string) => (a.changed[key] ?? 0) >= (b.changed[key] ?? 0)
  const pick = <T,>(part: 'notes' | 'review', x: Record<string, T>, y: Record<string, T>) => {
    const out: Record<string, T> = {}
    for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const key = `${part}/${id}`
      const known = a.changed[key] !== undefined || b.changed[key] !== undefined
      const value = known ? (newer(key) ? x[id] : y[id]) : x[id] ?? y[id]
      if (value !== undefined) out[id] = value
    }
    return out
  }
  const late = a.lastDay >= b.lastDay ? a : b
  return {
    xp: Math.max(a.xp, b.xp),
    stars: best(a.stars, b.stars), exams: best(a.exams, b.exams), games: best(a.games, b.games),
    daily: { ...a.daily, ...b.daily },
    notes: pick('notes', a.notes, b.notes),
    review: pick('review', a.review, b.review),
    profile: newer('profile') ? a.profile : b.profile,
    streak: a.lastDay === b.lastDay ? Math.max(a.streak, b.streak) : late.streak,
    lastDay: late.lastDay,
    bestCombo: Math.max(a.bestCombo, b.bestCombo),
    sound: a.sound, track: a.track ?? b.track,
    changed: best(a.changed, b.changed), epoch: a.epoch, owner: a.owner ?? b.owner,
  }
}
