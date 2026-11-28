// When should a task remind you, and which reminders are due right now?
//
// A task with a date and a time reminds you at that time. A task with only a date
// reminds you that morning at DEFAULT_TIME. Snoozing overrides both.

export const DEFAULT_TIME = '09:00'

// Reminders older than this when the app opens are skipped instead of all going off at
// once, e.g. after the laptop was closed for the weekend.
export const STALE_AFTER_MS = 12 * 60 * 60 * 1000

export function reminderAt(task) {
  if (task.done || !task.due) return null
  if (task.snoozeUntil) return new Date(task.snoozeUntil)
  const [y, m, d] = task.due.split('-').map(Number)
  const [hh, mm] = (task.time ?? DEFAULT_TIME).split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm)
}

export function dueReminders(tasks, now = new Date()) {
  const fire = []
  const stale = []
  for (const task of tasks) {
    if (task.remindedAt) continue
    const at = reminderAt(task)
    if (!at || at > now) continue
    if (now - at > STALE_AFTER_MS) stale.push(task)
    else fire.push(task)
  }
  return { fire, stale }
}

export function formatTime(time) {
  const [h, m] = time.split(':').map(Number)
  const suffix = h < 12 ? 'am' : 'pm'
  const hour = h % 12 || 12
  return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`
}
