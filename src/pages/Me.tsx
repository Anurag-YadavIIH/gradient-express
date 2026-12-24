import { useState } from 'react'
import { deleteAccount, signOut, useAccount } from '../account'
import { allStops, findStop, lines, tracks, trackStops } from '../content'
import { liveStreak, resetProgress, travelClass, update, useProgress, type Progress } from '../store'

const REPO = 'https://github.com/Anurag-YadavIIH/gradient-express'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Name, goal and the account buttons. Hidden on a copy of the site without accounts. */
function Profile() {
  const { player, admin, saved } = useAccount()
  const p = useProgress()
  const [ask, setAsk] = useState(false)
  const [problem, setProblem] = useState('')
  if (!player) return null
  const set = (change: Progress['profile']) => update((s) => ({ profile: { ...s.profile, ...change } }))
  const run = async (job: () => Promise<unknown>, message: string) => {
    setProblem('')
    try { if ((await job()) === false) setProblem(message) } catch { setProblem(message) }
  }
  return (
    <section className="card profile">
      <div className="profile-top">
        {player.photo && <img src={player.photo} alt="" width="64" height="64" referrerPolicy="no-referrer" />}
        <div><h2>{p.profile.name || player.name || 'Your profile'}</h2><p className="hint">{player.email}</p></div>
      </div>
      <label>Name<input maxLength={80} value={p.profile.name ?? player.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <label>What are you preparing for?<input maxLength={120} value={p.profile.goal ?? ''} placeholder="For example, ML engineer interviews" onChange={(e) => set({ goal: e.target.value })} /></label>
      <p className="hint" role="status">{saved === 'no' ? 'Not saved to your account yet. It will try again when you are online.' : saved === 'saving' ? 'Saving' : 'Saved to your account'}</p>
      <div className="row">
        {admin && <a className="btn btn-main" href="#/admin">See all players</a>}
        <button className="btn btn-quiet" onClick={() => run(signOut, 'Your last changes are not saved yet, so you are still signed in. Check your connection and try again.')}>Sign out</button>
      </div>
      {ask
        ? <p className="danger">This removes your account, progress and notes for good. Google will ask you to sign in once more.
            <button className="btn btn-quiet" onClick={() => run(deleteAccount, 'Your account was not deleted. Try again.')}>Delete my account</button>
            <button className="link" onClick={() => setAsk(false)}>Keep it</button></p>
        : <button className="link" onClick={() => setAsk(true)}>Delete my account</button>}
      {problem && <p className="say-bad" role="alert">{problem}</p>}
    </section>
  )
}

export function Me() {
  const { status } = useAccount()
  const p = useProgress()
  const [sure, setSure] = useState(false)
  const rank = travelClass(p.xp)
  const share = rank.at ? (p.xp - rank.from) / (rank.at - rank.from) : 1
  const noted = allStops.filter((s) => p.notes[s.stop.id])

  return (
    <main className="page">
      <Profile />
      <div className="ticket">
        <p className="ticket-line">Season pass</p>
        <h1>{rank.name}</h1>
        <div className="meter" role="img" aria-label={`${p.xp} points`}><i style={{ width: `${share * 100}%` }} /></div>
        <p>{p.xp} points{rank.at ? `, ${rank.next} at ${rank.at}` : ''}</p>
      </div>

      <dl className="facts">
        <div><dt>Days in a row</dt><dd>{liveStreak(p)}</dd></div>
        {tracks.map((t) => {
          const stops = trackStops(t.id)
          return <div key={t.id}><dt>{t.name} stops visited</dt><dd>{stops.filter((s) => p.stars[s.stop.id]).length} of {stops.length}</dd></div>
        })}
        <div><dt>Three-star stops</dt><dd>{Object.values(p.stars).filter((s) => s === 3).length}</dd></div>
        <div><dt>Ticket checks passed</dt><dd>{lines.filter((l) => (p.exams[l.id] ?? 0) >= 7).length} of {lines.length}</dd></div>
        <div><dt>Longest run of right answers</dt><dd>{p.bestCombo}</dd></div>
      </dl>

      <h2 className="section-title">My notes</h2>
      {noted.length === 0 && <p className="section-note">Write a note after any stop and it appears here.</p>}
      {noted.length > 0 && (
        <>
          <button className="btn btn-quiet" onClick={() => download('gradient-express-notes.md',
            noted.map((s) => `## ${s.stop.title} (${s.line.name})\n\n${p.notes[s.stop.id]}\n`).join('\n'))}>Download as a file</button>
          <ul className="notes">
            {noted.map((s) => (
              <li key={s.stop.id} style={{ '--line': findStop(s.stop.id)!.line.color } as React.CSSProperties}>
                <a href={`#/stop/${s.stop.id}`}>{s.stop.title}</a>
                <p>{p.notes[s.stop.id]}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="section-title">Settings</h2>
      <label className="switch"><input type="checkbox" checked={p.sound} onChange={(e) => update(() => ({ sound: e.target.checked }))} /><span>Sound</span></label>
      {sure
        ? <p className="danger">This deletes your points, stars and notes{status === 'in' ? ' on every device' : ' on this device'}.
            <button className="btn btn-quiet" onClick={() => { resetProgress(); setSure(false) }}>Delete everything</button>
            <button className="link" onClick={() => setSure(false)}>Keep it</button></p>
        : <button className="link" onClick={() => setSure(true)}>Start over</button>}

      <footer className="about">
        {status === 'in'
          ? <p>Your progress and notes are saved to your account, and the owner of this site can see them. <a href="#/privacy">How your data is used</a></p>
          : <p>Your progress stays in this browser. Only a question you type in Ask a doubt leaves it, to be answered by an AI service.</p>}
        <p>These lessons are for study. They are not medical or legal advice.</p>
        <p>Made by <a href="https://github.com/Anurag-YadavIIH">Anurag Yadav</a>. Found a mistake? <a href={`${REPO}/issues`}>Report it on GitHub</a>.</p>
      </footer>
    </main>
  )
}
