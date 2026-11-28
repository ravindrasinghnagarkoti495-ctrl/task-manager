import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { today } from './lib/dates'
import { createTask } from './lib/tasks'

// Tasks due today would otherwise ring their 9am reminder as soon as the app renders.
function quietTask(fields) {
  return { ...createTask(fields), remindedAt: new Date().toISOString() }
}

function list() {
  return screen.queryByRole('list')
}

function titles() {
  const ul = list()
  return ul ? within(ul).getAllByRole('listitem').map((li) => li.querySelector('.task__title')?.textContent) : []
}

beforeEach(() => {
  localStorage.clear()
})

describe('App', () => {
  it('adds a task to today when typed in the Today view', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('New task'), 'Write the README{Enter}')

    expect(titles()).toEqual(['Write the README'])
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })

  it('uses quick-add syntax for priority and date', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /all tasks/i }))

    await user.type(screen.getByLabelText('New task'), 'Pay rent !high @tomorrow{Enter}')

    const item = screen.getByText('Pay rent').closest('li')
    expect(within(item).getByRole('button', { name: /priority: high/i })).toBeInTheDocument()
    expect(item).toHaveTextContent('Tomorrow')
  })

  it('completing a task updates progress and moves it to Completed', async () => {
    const user = userEvent.setup()
    const seed = [quietTask({ title: 'Ship it', due: today() })]
    render(<App seed={seed} />)

    await user.click(screen.getByLabelText('Mark "Ship it" as done'))
    expect(screen.getByText(/all done for today/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /completed/i }))
    expect(titles()).toEqual(['Ship it'])
  })

  it('edits a task with double-click', async () => {
    const user = userEvent.setup()
    render(<App seed={[quietTask({ title: 'Old title', due: today() })]} />)

    await user.dblClick(screen.getByText('Old title'))
    const input = screen.getByLabelText('Edit task')
    await user.clear(input)
    await user.type(input, 'New title{Enter}')

    expect(titles()).toEqual(['New title'])
  })

  it('searches tasks', async () => {
    const user = userEvent.setup()
    const seed = ['Buy milk', 'Book flights', 'Call mum'].map((title) => createTask({ title }))
    render(<App seed={seed} />)
    await user.click(screen.getByRole('button', { name: /all tasks/i }))

    await user.type(screen.getByLabelText('Search tasks'), 'b')
    expect(titles()).toEqual(['Buy milk', 'Book flights'])

    await user.type(screen.getByLabelText('Search tasks'), 'xyz')
    expect(screen.getByText('No matches')).toBeInTheDocument()
  })

  it('saves tasks between visits', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.type(screen.getByLabelText('New task'), 'Remember me{Enter}')
    unmount()

    render(<App />)
    expect(titles()).toEqual(['Remember me'])
  })

  it('switches views with number keys and focuses the input with n', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.keyboard('2')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Upcoming')

    await user.keyboard('n')
    expect(screen.getByLabelText('New task')).toHaveFocus()
  })
})

describe('deleting', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('can be undone, and the undo goes away after a few seconds', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const seed = ['one', 'two', 'three'].map((title) => quietTask({ title, due: today() }))
    render(<App seed={seed} />)

    await user.click(screen.getByLabelText('Delete "two"'))
    expect(titles()).toEqual(['one', 'three'])

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(titles()).toEqual(['one', 'two', 'three'])

    await user.click(screen.getByLabelText('Delete "one"'))
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })
})

describe('editing details', () => {
  it('changes priority, date and time from the chip menus', async () => {
    const user = userEvent.setup()
    render(<App seed={[quietTask({ title: 'Plan trip', due: today() })]} />)
    const item = () => screen.getByText('Plan trip').closest('li')

    await user.click(within(item()).getByRole('button', { name: /priority: medium/i }))
    await user.click(screen.getByRole('menuitemradio', { name: /low/i }))
    expect(within(item()).getByRole('button', { name: /priority: low/i })).toBeInTheDocument()

    await user.click(within(item()).getByRole('button', { name: /reminder time: none/i }))
    await user.click(screen.getByRole('menuitemradio', { name: '6 pm' }))
    expect(within(item()).getByRole('button', { name: /reminder time: 6 pm/i })).toBeInTheDocument()

    await user.click(within(item()).getByRole('button', { name: /due date: today/i }))
    await user.click(screen.getByRole('menuitemradio', { name: /tomorrow/i }))
    // moved to tomorrow, so it leaves the Today list
    expect(screen.queryByText('Plan trip')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /upcoming/i }))
    expect(within(item()).getByRole('button', { name: /due date: tomorrow/i })).toBeInTheDocument()
  })

  it('closes the menu with Escape or a click outside', async () => {
    const user = userEvent.setup()
    render(<App seed={[quietTask({ title: 'Plan trip', due: today() })]} />)

    await user.click(screen.getByRole('button', { name: /priority: medium/i }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /priority: medium/i }))
    await user.click(screen.getByRole('heading', { level: 1 }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})

describe('reminders', () => {
  function minutesAgo(n) {
    const d = new Date(Date.now() - n * 60000)
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  it('shows an alert for a pending task whose time has come, and can snooze it', async () => {
    const user = userEvent.setup()
    // skip around midnight, when "a minute ago" would be yesterday
    if (new Date().getHours() === 0 && new Date().getMinutes() < 2) return
    const seed = [createTask({ title: 'Call the bank', due: today(), time: minutesAgo(1) })]
    render(<App seed={seed} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Call the bank')
    expect(alert).toHaveTextContent('still pending')

    await user.click(within(alert).getByRole('button', { name: 'Snooze 10 min' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem('task-manager:tasks'))[0]
    expect(new Date(saved.snoozeUntil).getTime()).toBeGreaterThan(Date.now() + 9 * 60000)
  })

  it('marking done from the alert completes the task', async () => {
    const user = userEvent.setup()
    if (new Date().getHours() === 0 && new Date().getMinutes() < 2) return
    render(<App seed={[createTask({ title: 'Pay rent', due: today(), time: minutesAgo(1) })]} />)

    const alert = await screen.findByRole('alert')
    await user.click(within(alert).getByRole('button', { name: 'Mark done' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Mark "Pay rent" as done')).toBeChecked()
  })

  it('does not ring for tasks that are done or in the future', () => {
    const later = new Date(Date.now() + 60 * 60000)
    const seed = [
      { ...createTask({ title: 'Finished', due: today(), time: minutesAgo(1) }), done: true },
      createTask({ title: 'Later', due: today(), time: `${String(later.getHours()).padStart(2, '0')}:00` }),
    ]
    if (later.getDate() !== new Date().getDate()) return
    render(<App seed={seed} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
