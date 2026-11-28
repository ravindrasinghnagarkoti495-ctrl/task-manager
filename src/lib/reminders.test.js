import { describe, expect, it } from 'vitest'
import { dueReminders, formatTime, reminderAt } from './reminders'
import { createTask, tasksReducer } from './tasks'

const task = (fields) => ({ ...createTask({ title: 't' }), ...fields })

describe('reminderAt', () => {
  it('uses the task time, or 9am when there is only a date', () => {
    expect(reminderAt(task({ due: '2026-03-10', time: '18:30' }))).toEqual(new Date(2026, 2, 10, 18, 30))
    expect(reminderAt(task({ due: '2026-03-10' }))).toEqual(new Date(2026, 2, 10, 9, 0))
  })

  it('has no reminder without a date or once done', () => {
    expect(reminderAt(task({}))).toBeNull()
    expect(reminderAt(task({ due: '2026-03-10', done: true }))).toBeNull()
  })

  it('snoozing replaces the time', () => {
    const until = new Date(2026, 2, 10, 18, 40)
    expect(reminderAt(task({ due: '2026-03-10', time: '18:30', snoozeUntil: until.toISOString() }))).toEqual(until)
  })
})

describe('dueReminders', () => {
  const now = new Date(2026, 2, 10, 18, 31)

  it('fires reminders whose time has passed, once', () => {
    const due = task({ due: '2026-03-10', time: '18:30' })
    const later = task({ due: '2026-03-10', time: '19:00' })
    const already = task({ due: '2026-03-10', time: '18:00', remindedAt: 'x' })
    expect(dueReminders([due, later, already], now)).toEqual({ fire: [due], stale: [] })
  })

  it('skips reminders that are much older instead of ringing them all', () => {
    const old = task({ due: '2026-03-08', time: '10:00' })
    expect(dueReminders([old], now)).toEqual({ fire: [], stale: [old] })
  })
})

describe('reducer reminder actions', () => {
  it('changing the date or time re-arms the reminder', () => {
    const t = task({ due: '2026-03-10', time: '18:30', remindedAt: 'x', snoozeUntil: 'y' })
    const [moved] = tasksReducer([t], { type: 'update', id: t.id, changes: { time: '20:00' } })
    expect(moved).toMatchObject({ time: '20:00', remindedAt: null, snoozeUntil: null })

    const [renamed] = tasksReducer([t], { type: 'update', id: t.id, changes: { title: 'new' } })
    expect(renamed.remindedAt).toBe('x')
  })

  it('snooze sets a new time and clears the reminded flag', () => {
    const t = task({ due: '2026-03-10', remindedAt: 'x' })
    const until = new Date(2026, 2, 10, 18, 40)
    const [snoozed] = tasksReducer([t], { type: 'snooze', id: t.id, until })
    expect(snoozed).toMatchObject({ snoozeUntil: until.toISOString(), remindedAt: null })
  })
})

describe('formatTime', () => {
  it('formats 24h times for people', () => {
    expect(formatTime('18:00')).toBe('6 pm')
    expect(formatTime('09:05')).toBe('9:05 am')
    expect(formatTime('00:30')).toBe('12:30 am')
    expect(formatTime('12:00')).toBe('12 pm')
  })
})
