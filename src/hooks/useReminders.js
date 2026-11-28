import { useEffect, useRef, useState } from 'react'
import { formatDue } from '../lib/dates'
import { dueReminders, formatTime } from '../lib/reminders'
import { playChime, unlockAudio } from '../lib/sound'

const CHECK_EVERY_MS = 15000

function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

async function showNotification(task) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  const when = task.time ? `${formatDue(task.due)}, ${formatTime(task.time)}` : formatDue(task.due)
  const options = {
    body: `${task.title}\nDue ${when.toLowerCase()} · still pending`,
    tag: task.id,
    icon: `${import.meta.env.BASE_URL}icon-192.png`,
    requireInteraction: true,
  }
  try {
    // Phones only allow notifications through a service worker.
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification('Task reminder', options)
    else new Notification('Task reminder', options)
  } catch {
    // notifications blocked or unavailable; the in-app alert still shows
  }
}

// Checks every few seconds for tasks whose reminder time has passed, then plays a sound,
// shows a system notification and returns them as in-app alerts.
export function useReminders(tasks, dispatch) {
  const [alertIds, setAlertIds] = useState([])
  const [permission, setPermission] = useState(() =>
    notificationsSupported() ? Notification.permission : 'unsupported',
  )
  const tasksRef = useRef(tasks)
  tasksRef.current = tasks

  useEffect(() => {
    function check() {
      const { fire, stale } = dueReminders(tasksRef.current, new Date())
      const ids = [...fire, ...stale].map((t) => t.id)
      if (!ids.length) return
      dispatch({ type: 'reminded', ids, now: new Date() })
      if (!fire.length) return
      setAlertIds((current) => [...current.filter((id) => !ids.includes(id)), ...fire.map((t) => t.id)])
      playChime()
      fire.forEach(showNotification)
    }

    check()
    const timer = setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pointerdown', unlockAudio)
    }
  }, [dispatch])

  async function enable() {
    unlockAudio()
    if (!notificationsSupported()) return
    setPermission(await Notification.requestPermission())
  }

  // only keep alerts for tasks that still exist and are still open
  const alerts = alertIds.map((id) => tasks.find((t) => t.id === id)).filter((t) => t && !t.done)

  return {
    alerts,
    dismiss: (id) => setAlertIds((current) => current.filter((x) => x !== id)),
    permission,
    enable,
  }
}
