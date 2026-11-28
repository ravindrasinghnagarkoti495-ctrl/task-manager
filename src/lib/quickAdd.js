import { addDays, today } from './dates'

// Lets you type everything in one line:
//   "Pay rent !high @tomorrow"  ->  { title: 'Pay rent', priority: 'high', due: <tomorrow> }
// Words starting with ! set the priority, words starting with @ set the due date.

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

export function parseQuickAdd(text, now = new Date()) {
  let priority = 'medium'
  let due = null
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
    }
    if (word) words.push(word)
  }

  return { title: words.join(' '), priority, due }
}
