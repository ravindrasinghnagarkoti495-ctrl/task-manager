import { addDays, today } from './dates'

// Lets you type everything in one line:
//   "Pay rent !high @tomorrow @6pm"  ->  { title: 'Pay rent', priority: 'high', due: <tomorrow>, time: '18:00' }
// Words starting with ! set the priority, words starting with @ set the due date or time.

const PRIORITIES = {
  '!high': 'high',
  '!h': 'high',
  '!medium': 'medium',
  '!med': 'medium',
  '!m': 'medium',
  '!low': 'low',
  '!l': 'low',
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

function parseDate(word, now) {
  const t = today(now)
  if (word === 'today') return t
  if (word === 'tomorrow' || word === 'tmrw') return addDays(t, 1)
  if (word === 'nextweek') return addDays(t, 7)
  if (/^\d{4}-\d{2}-\d{2}$/.test(word)) return word
  // "@fri", "@frid", "@friday" all work, "@frisbee" doesn't
  const weekday = word.length >= 3 ? WEEKDAYS.findIndex((day) => day.startsWith(word)) : -1
  if (weekday !== -1) {
    // next occurrence of that weekday; "@fri" on a Friday means next Friday
    const diff = (weekday - now.getDay() + 7) % 7 || 7
    return addDays(t, diff)
  }
  return null
}

// "5pm", "5:30pm", "17:30", "9am". A bare number like "@5" is ambiguous, so it needs
// either am/pm or a colon.
function parseTime(word) {
  const match = /^(\d{1,2})(?::(\d{2}))?(am|pm)?$/.exec(word)
  if (!match || (!match[2] && !match[3])) return null
  let hour = Number(match[1])
  const minute = Number(match[2] ?? 0)
  if (match[3]) {
    if (hour < 1 || hour > 12) return null
    hour = (hour % 12) + (match[3] === 'pm' ? 12 : 0)
  }
  if (hour > 23 || minute > 59) return null
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function parseQuickAdd(text, now = new Date()) {
  let priority = 'medium'
  let due = null
  let time = null
  const words = []

  for (const word of text.trim().split(/\s+/)) {
    const lower = word.toLowerCase()
    if (PRIORITIES[lower]) {
      priority = PRIORITIES[lower]
      continue
    }
    if (lower.startsWith('@') && lower.length > 1) {
      const date = parseDate(lower.slice(1), now)
      if (date) {
        due = date
        continue
      }
      const clock = parseTime(lower.slice(1))
      if (clock) {
        time = clock
        continue
      }
    }
    if (word) words.push(word)
  }

  // a time without a date means the next time that clock time comes around
  if (time && !due) {
    const [h, m] = time.split(':').map(Number)
    const passed = h * 60 + m <= now.getHours() * 60 + now.getMinutes()
    due = passed ? addDays(today(now), 1) : today(now)
  }

  return { title: words.join(' '), priority, due, time }
}
