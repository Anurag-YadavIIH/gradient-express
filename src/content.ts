import { parseLessons, type Question, type Stop } from './parse'

const files = import.meta.glob('./content/*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export type TrackId = 'ai' | 'dsa'

/** Two separate courses. Each has its own map, exams, labs and revision. */
export const tracks: Array<{ id: TrackId; name: string; about: string }> = [
  { id: 'ai', name: 'AI and ML', about: 'Statistics, maths, machine learning, medical imaging, LLMs and MLOps' },
  { id: 'dsa', name: 'DSA', about: 'Data structures and algorithms for coding rounds' },
]
export const isTrack = (id?: string): id is TrackId => tracks.some((t) => t.id === id)

export interface Line {
  id: string
  track: TrackId
  name: string
  about: string
  color: string
  stops: Stop[]
}

const meta: Array<[file: string, id: string, name: string, about: string, color: string]> = [
  ['01-stats', 'stats', 'Statistics', 'Chance, tests and uncertainty', '#c1121f'],
  ['02-maths', 'maths', 'Maths for ML', 'Matrices, gradients, backprop', '#6b3fa0'],
  ['03-ml', 'ml', 'Classical ML', 'Regression to clustering', '#1d4fa3'],
  ['05-dsa1', 'dsa1', 'DSA: arrays and search', 'Big O, hashing, windows, sorting', '#12714a'],
  ['06-dsa2', 'dsa2', 'DSA: trees, graphs, DP', 'Linked lists to dynamic programming', '#00737e'],
  ['07-vision', 'vision', 'Computer vision', 'CNNs, U-Net, detection, ViT', '#b93a0b'],
  ['08-imaging', 'imaging', 'Medical imaging', 'Filters, OCT, CT, MRI, DICOM', '#a01a6d'],
  ['04-data', 'data', 'Data and AI basics', 'SQL, indexes, search, Bayes nets', '#7a4a1e'],
  ['09-llm', 'llm', 'LLMs', 'Attention, LoRA, RAG, agents', '#4a5d00'],
  ['10-ops', 'ops', 'MLOps and healthcare', 'Serving, drift, design, validation', '#40535c'],
]

export const lines: Line[] = meta.map(([file, id, name, about, color]) => ({
  id, track: id.startsWith('dsa') ? 'dsa' : 'ai', name, about, color, stops: parseLessons(files[`./content/${file}.txt`]),
}))

export interface Place { line: Line; stop: Stop; index: number }

const places = new Map<string, Place>()
const questions = new Map<string, { q: Question; place: Place }>()
for (const line of lines) {
  line.stops.forEach((stop, index) => {
    const place = { line, stop, index }
    places.set(stop.id, place)
    for (const q of stop.questions) questions.set(q.id, { q, place })
  })
}

export const allStops = [...places.values()]
export const allQuestions = [...questions.values()]
export const trackLines = (t: TrackId) => lines.filter((l) => l.track === t)
export const trackStops = (t: TrackId) => allStops.filter((s) => s.line.track === t)
export const trackQuestions = (t: TrackId) => allQuestions.filter((x) => x.place.line.track === t)
export const findLine = (id: string) => lines.find((l) => l.id === id)
export const findStop = (id: string) => places.get(id)
export const findQuestion = (id: string) => questions.get(id)
