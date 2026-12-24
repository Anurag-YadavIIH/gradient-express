import raw from './study.txt?raw'
import type { TrackId } from './content'

/** Videos and notes for every stop, from src/study.txt. All of them are free and made by other people. */
export interface Source { kind: 'video' | 'notes'; url: string; title: string; by: string }

export function parseStudy(text: string): Map<string, Source[]> {
  const out = new Map<string, Source[]>()
  let list: Source[] = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const body = line.slice(2)
    if (line[0] === '@') { out.set(body.trim(), (list = [])); continue }
    const [where, title, by] = body.split(' | ').map((x) => x.trim())
    if (line[0] === 'v') list.push({ kind: 'video', url: `https://www.youtube.com/watch?v=${where}`, title, by })
    else if (line[0] === 'n') list.push({ kind: 'notes', url: where, title, by })
    else throw new Error(`Line out of place: ${line}`)
  }
  return out
}

const all = parseStudy(raw)
export const studyFor = (stop: string) => all.get(stop) ?? []

export interface Book { title: string; about: string; url: string; color: string }

/** Whole courses and books, for anyone who wants the full story. */
export const shelf: Record<TrackId, Book[]> = {
  ai: [
    { title: 'Introduction to Statistical Learning', about: 'Statistics and classical ML', url: 'https://www.statlearning.com/', color: '#1d4fa3' },
    { title: 'Mathematics for ML', about: 'Algebra, calculus, probability', url: 'https://mml-book.github.io/', color: '#6b3fa0' },
    { title: 'Dive into Deep Learning', about: 'Deep learning with code', url: 'https://d2l.ai/', color: '#00737e' },
    { title: 'Understanding Deep Learning', about: 'Clear pictures and proofs', url: 'https://udlbook.github.io/udlbook/', color: '#a01a6d' },
    { title: 'First Principles of Computer Vision', about: 'Video lectures on imaging', url: 'https://fpcv.cs.columbia.edu/', color: '#b93a0b' },
  ],
  dsa: [
    { title: 'NeetCode roadmap', about: 'What to solve, in order', url: 'https://neetcode.io/roadmap', color: '#12714a' },
    { title: 'Tech Interview Handbook', about: 'One-page cheat sheets', url: 'https://www.techinterviewhandbook.org/algorithms/study-cheatsheet/', color: '#1d4fa3' },
    { title: 'USACO Guide', about: 'From easy to hard, with proofs', url: 'https://usaco.guide/', color: '#6b3fa0' },
    { title: 'VisuAlgo', about: 'Watch algorithms move', url: 'https://visualgo.net/en', color: '#b93a0b' },
  ],
}
