import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { useConfirm } from '../components/ConfirmModal'
import { IconTrash } from '../components/Icons'
import type { AppNotification } from '../types'

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

export function NotificationsPage() {
  const { currentUser, refreshUnreadNotifications } = useApp()
  const confirm = useConfirm()
  const isAdmin = currentUser?.role === 'admin'
  const [rows, setRows] = useState<AppNotification[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [replyId, setReplyId] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [replyNote, setReplyNote] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    const { notifications } = await api.notifications()
    setRows(notifications)
    await refreshUnreadNotifications().catch(() => undefined)
  }, [refreshUnreadNotifications])

  useEffect(() => {
    void load().catch((e: Error) => setError(e.message))
  }, [load])

  async function markOne(id: string) {
    await api.markNotificationRead(id)
    setRows((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    await refreshUnreadNotifications().catch(() => undefined)
  }

  async function markAll() {
    setBusy(true)
    try {
      await api.markAllNotificationsRead()
      setRows((prev) => prev.map((n) => ({ ...n, isRead: true })))
      await refreshUnreadNotifications().catch(() => undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not mark as read')
    } finally {
      setBusy(false)
    }
  }

  async function sendReply(id: string) {
    setSending(true)
    setError(null)
    setReplyNote(null)
    try {
      await api.replyToNotification(id, reply)
      setReply('')
      setReplyId(null)
      setReplyNote('Reply sent. The user will see it in Notifications.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the reply')
    } finally {
      setSending(false)
    }
  }

  async function remove(ids: string[]) {
    const ok = await confirm({
      title: ids.length === 1 ? 'Delete notification' : 'Delete notifications',
      message: ids.length === 1 ? 'Delete this notification?' : `Delete ${ids.length} notifications?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    setBusy(true)
    setError(null)
    try {
      await api.deleteNotifications(ids)
      setRows((prev) => prev.filter((n) => !ids.includes(n.id)))
      setPicked((prev) => prev.filter((id) => !ids.includes(id)))
      if (replyId && ids.includes(replyId)) {
        setReplyId(null)
        setReply('')
      }
      await refreshUnreadNotifications().catch(() => undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete')
    } finally {
      setBusy(false)
    }
  }

  function toggle(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const unread = rows.filter((n) => !n.isRead).length
  const allPicked = rows.length > 0 && rows.every((n) => picked.includes(n.id))

  return (
    <section className="module-panel">
      <PageHeader
        title="Notifications"
        description="Payment alerts, feedback, and replies."
        actions={
          <>
            {unread > 0 && (
              <button type="button" className="btn ghost" disabled={busy} onClick={() => void markAll()}>
                Mark all read
              </button>
            )}
            {isAdmin && picked.length > 0 && (
              <button type="button" className="btn ghost" disabled={busy} onClick={() => void remove(picked)}>
                Delete selected
              </button>
            )}
            {isAdmin && rows.length > 0 && (
              <button
                type="button"
                className="btn ghost"
                disabled={busy}
                onClick={() => void remove(rows.map((n) => n.id))}
              >
                Delete all
              </button>
            )}
          </>
        }
      />

      {error && <p className="error">{error}</p>}
      {replyNote && <p className="success">{replyNote}</p>}

      {rows.length === 0 ? (
        <p className="empty">No notifications yet.</p>
      ) : (
        <ul className="notification-list">
          {isAdmin && (
            <li className="notification-select-all">
              <label>
                <input
                  type="checkbox"
                  checked={allPicked}
                  onChange={() => setPicked(allPicked ? [] : rows.map((n) => n.id))}
                />
                Select all
              </label>
            </li>
          )}
          {rows.map((n) => (
            <li key={n.id} className={`notification-row ${n.isRead ? 'is-read' : 'is-unread'}`}>
              {isAdmin && (
                <input
                  type="checkbox"
                  aria-label={`Select ${n.title}`}
                  checked={picked.includes(n.id)}
                  onChange={() => toggle(n.id)}
                />
              )}
              <div className="notification-copy">
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <span className="muted">{formatWhen(n.createdAt)}</span>
                {(n.type === 'feedback' || n.type === 'user_email') &&
                  (replyId === n.id ? (
                    <form
                      className="notification-reply"
                      onSubmit={(e) => {
                        e.preventDefault()
                        void sendReply(n.id)
                      }}
                    >
                      <label>
                        Reply
                        <textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} required />
                      </label>
                      <div className="notification-reply-actions">
                        <button type="submit" className="btn primary sm" disabled={sending}>
                          {sending ? 'Sending…' : 'Send reply'}
                        </button>
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled={sending}
                          onClick={() => {
                            setReplyId(null)
                            setReply('')
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setReplyId(n.id)
                        setReply('')
                        setReplyNote(null)
                      }}
                    >
                      Reply
                    </button>
                  ))}
              </div>
              <div className="notification-actions">
                {!n.isRead && (
                  <button type="button" className="btn ghost sm" onClick={() => void markOne(n.id)}>
                    Mark read
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Delete"
                    aria-label={`Delete ${n.title}`}
                    disabled={busy}
                    onClick={() => void remove([n.id])}
                  >
                    <IconTrash className="ico" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
