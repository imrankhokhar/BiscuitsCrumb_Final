import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../../lib/api'
import { useApp } from '../../context/AppContext'
import { SettingsBack } from '../../components/SettingsBack'
import { useConfirm } from '../../components/ConfirmModal'
import type { EmailTemplate } from '../../types'

type Draft = {
  id: string | null
  code: string
  name: string
  subject: string
  body: string
}

const EMPTY_DRAFT: Draft = { id: null, code: '', name: '', subject: '', body: '' }

const PLACEHOLDERS = [
  { token: '{{name}}', label: 'Name' },
  { token: '{{amount}}', label: 'Amount' },
  { token: '{{appName}}', label: 'App name' },
  { token: '{{tagline}}', label: 'Tagline' },
]

export function TemplatesSettingsPage() {
  const { can } = useApp()
  const confirm = useConfirm()
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const canEdit = can('settings.update')
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const bodyCaret = useRef({ start: 0, end: 0 })

  function rememberBodyCaret() {
    const el = bodyRef.current
    if (!el) return
    bodyCaret.current = { start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 }
  }

  function insertPlaceholder(token: string) {
    const { start, end } = bodyCaret.current
    setDraft((row) => {
      if (!row) return row
      const at = Math.min(start, row.body.length)
      const until = Math.min(Math.max(end, at), row.body.length)
      const body = row.body.slice(0, at) + token + row.body.slice(until)
      const cursor = at + token.length
      bodyCaret.current = { start: cursor, end: cursor }
      return { ...row, body }
    })
    window.requestAnimationFrame(() => {
      const el = bodyRef.current
      const cursor = bodyCaret.current.start
      el?.focus()
      el?.setSelectionRange(cursor, cursor)
    })
  }

  useEffect(() => {
    void api
      .templates()
      .then((r) => setTemplates(r.templates))
      .catch((err: Error) => setError(err.message))
      .finally(() => setReady(true))
  }, [])

  function openNew() {
    setError(null)
    bodyCaret.current = { start: 0, end: 0 }
    setDraft({ ...EMPTY_DRAFT })
  }

  function openEdit(template: EmailTemplate) {
    setError(null)
    const end = template.body.length
    bodyCaret.current = { start: end, end }
    setDraft({
      id: template.id,
      code: template.code,
      name: template.name,
      subject: template.subject,
      body: template.body,
    })
  }

  async function saveTemplate(e: FormEvent) {
    e.preventDefault()
    if (!draft) return
    const name = draft.name.trim()
    const subject = draft.subject.trim()
    const body = draft.body.trim()
    if (!draft.id && !/^[a-z0-9_]{2,40}$/.test(draft.code)) {
      setError('Code must be 2–40 characters: lowercase letters, numbers, and underscores.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (draft.id) {
        const { template } = await api.updateTemplate(draft.id, { name, subject, body })
        setTemplates((prev) =>
          prev.map((row) => (row.id === template.id ? template : row)).sort((a, b) => a.name.localeCompare(b.name)),
        )
      } else {
        const { template } = await api.createTemplate({ code: draft.code, name, subject, body })
        setTemplates((prev) => [...prev, template].sort((a, b) => a.name.localeCompare(b.name)))
      }
      setDraft(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Template save failed')
    } finally {
      setBusy(false)
    }
  }

  async function remove(template: EmailTemplate) {
    const ok = await confirm({
      title: 'Delete template',
      message: `Delete "${template.name}"? This cannot be undone.`,
      confirmLabel: 'Delete template',
      tone: 'danger',
    })
    if (!ok) return
    setError(null)
    try {
      await api.deleteTemplate(template.id)
      setTemplates((prev) => prev.filter((row) => row.id !== template.id))
      if (draft?.id === template.id) setDraft(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <section>
      <SettingsBack current="Email templates" />
      <div className="page-header">
        <div className="page-header-row">
          <div className="page-header-copy">
            <h1>Email templates</h1>
            <p className="page-desc">Choose a placeholder to insert it into the message.</p>
          </div>
          {canEdit && !draft && (
            <div className="page-header-actions">
              <button type="button" className="btn primary" onClick={openNew}>
                Add template
              </button>
            </div>
          )}
        </div>
      </div>

      {error && !draft && <p className="error">{error}</p>}

      {!draft && (
        <div className="panel">
          {!ready ? (
            <p className="muted">Loading templates…</p>
          ) : templates.length === 0 ? (
            <p className="muted">No email templates yet.</p>
          ) : (
            <ul className="email-log">
              {templates.map((template) => (
                <li key={template.id}>
                  <strong>
                    {template.name} <span className="muted">({template.code})</span>
                  </strong>
                  <span className="muted">{template.subject}</span>
                  {canEdit && (
                    <div className="row-actions" style={{ marginTop: '0.5rem' }}>
                      <button type="button" className="btn ghost" onClick={() => openEdit(template)}>
                        Edit
                      </button>
                      <button type="button" className="btn ghost" onClick={() => void remove(template)}>
                        Delete
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {draft && canEdit && (
        <form className="panel stack" onSubmit={(e) => void saveTemplate(e)}>
          <h2>{draft.id ? `Edit: ${draft.code}` : 'New template'}</h2>
          {!draft.id && (
            <label>
              Code
              <input
                value={draft.code}
                onChange={(e) => setDraft((row) => (row ? { ...row, code: e.target.value.toLowerCase() } : row))}
                placeholder="e.g. payable_reminder"
                pattern="[a-z0-9_]{2,40}"
                required
              />
            </label>
          )}
          <label>
            Name
            <input
              value={draft.name}
              onChange={(e) => setDraft((row) => (row ? { ...row, name: e.target.value } : row))}
              required
            />
          </label>
          <label>
            Subject
            <input
              value={draft.subject}
              onChange={(e) => setDraft((row) => (row ? { ...row, subject: e.target.value } : row))}
              required
            />
          </label>
          <label>
            Placeholder
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) insertPlaceholder(e.target.value)
              }}
            >
              <option value="">Choose a placeholder</option>
              {PLACEHOLDERS.map((item) => (
                <option key={item.token} value={item.token}>
                  {item.label} ({item.token})
                </option>
              ))}
            </select>
          </label>
          <label>
            Body
            <textarea
              ref={bodyRef}
              rows={8}
              value={draft.body}
              onSelect={rememberBodyCaret}
              onKeyUp={rememberBodyCaret}
              onClick={rememberBodyCaret}
              onBlur={rememberBodyCaret}
              onChange={(e) => {
                rememberBodyCaret()
                setDraft((row) => (row ? { ...row, body: e.target.value } : row))
              }}
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <div className="row-actions">
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? 'Saving…' : draft.id ? 'Save template' : 'Add template'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
