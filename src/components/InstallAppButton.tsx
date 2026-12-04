import { useEffect, useState } from 'react'

type InstallEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function alreadyInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function InstallAppButton() {
  const [event, setEvent] = useState<InstallEvent | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (alreadyInstalled()) return

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallEvent)
    }
    const onInstalled = () => setEvent(null)

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!event) return null

  async function install() {
    if (!event || busy) return
    setBusy(true)
    try {
      await event.prompt()
      await event.userChoice
      setEvent(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button type="button" className="install-launch" onClick={() => void install()} disabled={busy}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <path
          d="M12 3v10m0 0 3.5-3.5M12 13 8.5 9.5M5 17.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{busy ? 'Installing…' : 'Install app'}</span>
    </button>
  )
}
