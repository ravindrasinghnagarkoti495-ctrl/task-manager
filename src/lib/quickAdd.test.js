import { describe, expect, it } from 'vitest'
import { addDays, formatDue } from './dates'
import { parseQuickAdd } from './quickAdd'

// Tuesday 10 March 2026, mid-day so timezone offsets don't matter
const NOW = new Date(2026, 2, 10, 12, 0)

describe('parseQuickAdd', () => {
  it('returns plain text as the title', () => {
    expect(parseQuickAdd('  Buy milk  ', NOW)).toEqual({ title: 'Buy milk', priority: 'medium', due: null, time: null })
  })

  it('picks up priority and date anywhere in the text', () => {
    expect(parseQuickAdd('Pay rent !high @tomorrow', NOW)).toEqual({
      title: 'Pay rent',
      priority: 'high',
      due: '2026-03-11',
      time: null,
    })
    expect(parseQuickAdd('!l @today stretch', NOW)).toEqual({
      title: 'stretch',
      priority: 'low',
      due: '2026-03-10',
      time: null,
    })
  })

  it('understands weekdays as the next occurrence', () => {
    expect(parseQuickAdd('Demo @fri', NOW).due).toBe('2026-03-13')
    expect(parseQuickAdd('Demo @friday', NOW).due).toBe('2026-03-13')
    // today is Tuesday, so @tue means next week
    expect(parseQuickAdd('Standup @tue', NOW).due).toBe('2026-03-17')
  })

  it('accepts ISO dates', () => {
    expect(parseQuickAdd('Trip @2026-04-01', NOW).due).toBe('2026-04-01')
  })

  it('leaves unknown @words and emails in the title', () => {
    expect(parseQuickAdd('Email bob@example.com about @frisbee', NOW)).toEqual({
      title: 'Email bob@example.com about @frisbee',
      priority: 'medium',
      due: null,
      time: null,
    })
  })

  it('reads times in 12h and 24h format', () => {
    expect(parseQuickAdd('Call @tomorrow @6pm', NOW)).toMatchObject({ title: 'Call', due: '2026-03-11', time: '18:00' })
    expect(parseQuickAdd('Gym @7:30am @fri', NOW).time).toBe('07:30')
    expect(parseQuickAdd('Standup @09:15 @mon', NOW).time).toBe('09:15')
    expect(parseQuickAdd('Lunch @12pm @today', NOW).time).toBe('12:00')
    expect(parseQuickAdd('Sleep @12am @today', NOW).time).toBe('00:00')
  })

  it('a time without a date means today, or tomorrow if that time has passed', () => {
    // NOW is 12:00
    expect(parseQuickAdd('Tea @4pm', NOW)).toMatchObject({ due: '2026-03-10', time: '16:00' })
    expect(parseQuickAdd('Run @7am', NOW)).toMatchObject({ due: '2026-03-11', time: '07:00' })
  })

  it('ignores things that only look like times', () => {
    expect(parseQuickAdd('Room @5', NOW)).toMatchObject({ title: 'Room @5', time: null })
    expect(parseQuickAdd('Odd @25:00', NOW)).toMatchObject({ title: 'Odd @25:00', time: null })
    expect(parseQuickAdd('Odd @13pm', NOW)).toMatchObject({ title: 'Odd @13pm', time: null })
  })
})

describe('dates', () => {
  it('adds days across month boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('formats nearby dates in words', () => {
    expect(formatDue('2026-03-10', NOW)).toBe('Today')
    expect(formatDue('2026-03-11', NOW)).toBe('Tomorrow')
    expect(formatDue('2026-03-09', NOW)).toBe('Yesterday')
    expect(formatDue('2026-03-20', NOW)).toBe('20 Mar')
    expect(formatDue('2027-01-05', NOW)).toBe('5 Jan 2027')
  })
})
