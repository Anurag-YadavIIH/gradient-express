import { useEffect, useState } from 'react'
import { listPlayers, useAccount } from '../account'
import type { Row } from '../account/cloud'
import { trackStops } from '../content'
import { toCsv } from '../csv'

const day = (d?: Date) => d?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) ?? ''
const within = (d: Date | undefined, days: number) => !!d && Date.now() - d.getTime() < days * 86_400_000

export function Admin() {
  const { admin } = useAccount()
  const [rows, setRows] = useState<Row[]>([])
  const [more, setMore] = useState<unknown>()
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [text, setText] = useState('')

  const load = async (after?: unknown) => {
    setState('loading')
    try {
      const page = await listPlayers(after)
      setRows((old) => (after ? [...old, ...page.rows] : page.rows))
      setMore(page.more)
      setState('ready')
    } catch { setState('failed') }
  }
  useEffect(() => { if (admin) void load() }, [admin])

  if (!admin) return <main className="page"><h1 className="lesson-title">Players</h1><p className="lesson-idea">This page is only for the owner of the site.</p></main>

  const find = text.trim().toLowerCase()
  const shown = rows.filter((r) => `${r.name} ${r.email} ${r.goal}`.toLowerCase().includes(find))
  const stops = { ai: trackStops('ai').length, dsa: trackStops('dsa').length }
  const save = () => {
    const csv = toCsv([
      ['Name', 'Email', 'Goal', 'Joined', 'Last active', 'Points', 'Days in a row', 'AI and ML stops', 'DSA stops', 'Ticket checks passed', 'AI mock', 'DSA mock'],
      ...shown.map((r) => [r.name, r.email, r.goal, r.joined?.toISOString().slice(0, 10), r.lastActive?.toISOString().slice(0, 10), r.points, r.streak, r.ai, r.dsa, r.passed, r.mockAi, r.mockDsa]),
    ])
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: 'gradient-express-players.csv' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <main className="page admin">
      <h1 className="lesson-title">Players</h1>
      <dl className="totals">
        <div><dt>Players{more ? ' loaded' : ''}</dt><dd>{rows.length}</dd></div>
        <div><dt>Active in 24 hours</dt><dd>{rows.filter((r) => within(r.lastActive, 1)).length}</dd></div>
        <div><dt>Active in 7 days</dt><dd>{rows.filter((r) => within(r.lastActive, 7)).length}</dd></div>
        <div><dt>New in 7 days</dt><dd>{rows.filter((r) => within(r.joined, 7)).length}</dd></div>
      </dl>
      <div className="admin-tools">
        <input className="find" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Find a name, email or goal" aria-label="Find a player" />
        <button className="btn btn-quiet" disabled={!shown.length} onClick={save}>Download CSV</button>
      </div>
      {state === 'failed' && <p className="say-bad" role="alert">The list did not load. <button className="link" onClick={() => load()}>Try again</button></p>}
      {state === 'ready' && !shown.length && <p className="section-note">{rows.length ? 'Nobody matches.' : 'Nobody has signed in yet.'}</p>}
      {shown.length > 0 && (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Players">
          <table className="players">
            <thead><tr><th>Player</th><th>Points</th><th>AI and ML</th><th>DSA</th><th>Checks</th><th>Mock AI</th><th>Mock DSA</th><th>Joined</th><th>Last active</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.uid}>
                  <th scope="row"><b>{r.name}</b><small>{r.email}</small>{r.goal && <small>Goal: {r.goal}</small>}</th>
                  <td>{r.points}</td><td>{r.ai}/{stops.ai}</td><td>{r.dsa}/{stops.dsa}</td><td>{r.passed}</td><td>{r.mockAi ?? ''}</td><td>{r.mockDsa ?? ''}</td><td>{day(r.joined)}</td><td>{day(r.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {state === 'loading' && <p className="hint" role="status">Loading</p>}
      {Boolean(more) && state === 'ready' && <div className="actions"><button className="btn btn-quiet" onClick={() => load(more)}>Load 200 more</button></div>}
      <p className="hint">This is personal data. Keep the file safe and delete it when you no longer need it.</p>
    </main>
  )
}
