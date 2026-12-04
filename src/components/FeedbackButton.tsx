import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../lib/api'

type Tab = 'feedback' | 'email'

export function FeedbackButton() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('feedback')
  const [feedback, setFeedback] = useState('')
  const [subject, setSubject] = useState('')
  const [emailBody, setEmailBody] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy])

  function close() {
    if (!busy) setOpen(false)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      if (tab === 'feedback') {
        await api.sendToAdmin('feedback', 'Feedback', feedback)
        setFeedback('')
        setMessage('Feedback sent to the admin.')
      } else {
        await api.sendToAdmin('email', subject, emailBody)
        setSubject('')
        setEmailBody('')
        setMessage('Email sent to the admin.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="feedback-launch" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path
            d="M6 6.5A2.5 2.5 0 0 1 8.5 4h7A2.5 2.5 0 0 1 18 6.5v6A2.5 2.5 0 0 1 15.5 15H12l-3.2 3.2c-.6.6-1.8.2-1.8-.7V15h-.9A2.5 2.5 0 0 1 4 12.5v-6A2.5 2.5 0 0 1 6.5 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
        <span>Feedback</span>
      </button>

      {open && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
            <div className="modal-head">
              <h2 id="feedback-title">Contact admin</h2>
              <button type="button" className="btn ghost sm" onClick={close} disabled={busy}>
                Close
              </button>
            </div>
            <div className="pay-mode-row">
              <button
                type="button"
                className={`btn pay-mode-btn ${tab === 'feedback' ? 'primary' : 'ghost'}`}
                onClick={() => {
                  setTab('feedback')
                  setMessage(null)
                  setError(null)
                }}
              >
                Feedback
              </button>
              <button
                type="button"
                className={`btn pay-mode-btn ${tab === 'email' ? 'primary' : 'ghost'}`}
                onClick={() => {
                  setTab('email')
                  setMessage(null)
                  setError(null)
                }}
              >
                Email admin
              </button>
            </div>
            <form className="stack" onSubmit={(e) => void onSubmit(e)}>
              {tab === 'feedback' ? (
                <label>
                  Your feedback
                  <textarea rows={6} value={feedback} onChange={(e) => setFeedback(e.target.value)} required />
                </label>
              ) : (
                <>
                  <label>
                    Subject
                    <input value={subject} onChange={(e) => setSubject(e.target.value)} required />
                  </label>
                  <label>
                    Message
                    <textarea rows={6} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} required />
                  </label>
                </>
              )}
              {error && <p className="error">{error}</p>}
              {message && <p className="success">{message}</p>}
              <button type="submit" className="btn primary" disabled={busy}>
                {busy ? 'Sending…' : tab === 'feedback' ? 'Send feedback' : 'Send email'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
