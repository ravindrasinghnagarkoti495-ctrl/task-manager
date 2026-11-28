import { describe, expect, it } from 'vitest'
import { addDays, formatDue } from './dates'
import { parseQuickAdd } from './quickAdd'

// Tuesday 10 March 2026, mid-day so timezone offsets don't matter
const NOW = new Date(2026, 2, 10, 12, 0)

describe('parseQuickAdd', () => {
  it('returns plain text as the title', () => {
    expect(parseQuickAdd('  Buy milk  ', NOW)).toEqual({ title: 'Buy milk', priority: 'medium', due: null })
  })

  it('picks up priority and date anywhere in the text', () => {
    expect(parseQuickAdd('Pay rent !high @tomorrow', NOW)).toEqual({
      title: 'Pay rent',
      priority: 'high',
      due: '2026-03-11',
    })
    expect(parseQuickAdd('!l @today stretch', NOW)).toEqual({ title: 'stretch', priority: 'low', due: '2026-03-10' })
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
    })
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
