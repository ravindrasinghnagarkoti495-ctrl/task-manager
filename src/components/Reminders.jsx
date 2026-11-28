import { formatDue } from '../lib/dates'
import { formatTime } from '../lib/reminders'

const SNOOZE_MS = 10 * 60 * 1000

export function BellIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 16v-5a6 6 0 1112 0v5l1.5 2h-15L6 16z" />
      <path d="M10 20.5a2 2 0 004 0" />
    </svg>
  )
}

export function ReminderToggle({ permission, onEnable }) {
  if (permission === 'unsupported') return null
  if (permission === 'granted') {
    return (
      <span className="reminder-toggle reminder-toggle--on" title="You'll get a sound and a notification when a task is due">
        <BellIcon />
        Reminders on
      </span>
    )
  }
  if (permission === 'denied') {
    return (
      <span
        className="reminder-toggle reminder-toggle--off"
        title="Notifications are blocked. Allow them for this site in your browser settings."
      >
        <BellIcon />
        Reminders blocked
      </span>
    )
  }
  return (
    <button type="button" className="reminder-toggle" onClick={onEnable}>
      <BellIcon />
      Turn on reminders
    </button>
  )
}

export function ReminderAlerts({ alerts, onDone, onSnooze, onDismiss }) {
  if (!alerts.length) return null
  return (
    <div className="alerts" aria-live="assertive">
      {alerts.map((task) => (
        <div className="alert" role="alert" key={task.id}>
          <span className="alert__icon">
            <BellIcon />
          </span>
          <div className="alert__body">
            <p className="alert__label">
              Reminder · {formatDue(task.due)}
              {task.time ? `, ${formatTime(task.time)}` : ''}
            </p>
            <p className="alert__title">{task.title}</p>
            <p className="alert__hint">This task is still pending.</p>
            <div className="alert__actions">
              <button type="button" className="alert__primary" onClick={() => onDone(task.id)}>
                Mark done
              </button>
              <button type="button" onClick={() => onSnooze(task.id, new Date(Date.now() + SNOOZE_MS))}>
                Snooze 10 min
              </button>
            </div>
          </div>
          <button type="button" className="alert__close" aria-label="Dismiss reminder" onClick={() => onDismiss(task.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
