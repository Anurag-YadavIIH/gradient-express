import { useState } from 'react'
import { signIn } from '../account'
import { Train } from '../ui'

const messages: Record<string, string> = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed. Try again when you are ready.',
  'auth/cancelled-popup-request': '',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
}

export function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <main className="page home login">
      <section className="platform">
        <div className="signpost"><div className="board"><h1 className="board-title">Gradient Express</h1><p className="board-small">Learn AI, medical imaging, maths and DSA by playing</p></div></div>
        <div className="track"><Train color="#1f64a6" /></div>
        <div className="platform-floor">
          <p className="lead">Sign in to start. Your progress and notes follow you to every device. It is free.</p>
          <button className="btn btn-main" disabled={busy} onClick={async () => {
            setBusy(true); setError('')
            try { await signIn() } catch (e) {
              const code = (e as { code?: string }).code ?? ''
              setError(messages[code] ?? 'Sign-in did not work. Try again.')
            }
            setBusy(false)
          }}>Continue with Google</button>
          {error && <p className="say-bad" role="alert">{error}</p>}
          <p className="hint">By continuing you agree that your name, email, progress and notes are saved, and that the owner of this site can see them. <a href="#/privacy">How your data is used</a></p>
        </div>
      </section>
    </main>
  )
}

export function Privacy() {
  return (
    <main className="page privacy">
      <h1 className="lesson-title">How your data is used</h1>
      <h2>What is saved</h2>
      <p>Your name and email from Google, your progress, exam scores, notes, goal, and the dates you joined and last played. Your Google password is never shared with this site.</p>
      <h2>Who can see it</h2>
      <p>You, and Anurag Yadav, who runs this site. Other players cannot see it. It is not sold and not used for ads.</p>
      <h2>Why</h2>
      <p>To keep your progress on every device, and to see which topics help people so that the lessons improve.</p>
      <h2>Where it is kept</h2>
      <p>In Google Firebase. A question you type in Ask a doubt goes to Groq, an AI service, to be answered. It is not saved with your account.</p>
      <h2>How to remove it</h2>
      <p>Open Me and choose Delete my account. Your saved data is removed straight away.</p>
      <h2>Age</h2>
      <p>If you are under 18, ask a parent or guardian to agree before you sign in.</p>
      <h2>Questions</h2>
      <p>Write to Anurag through <a href="https://github.com/Anurag-YadavIIH">GitHub</a>.</p>
      <div className="actions"><a className="btn btn-main" href="#/">Back</a></div>
    </main>
  )
}
