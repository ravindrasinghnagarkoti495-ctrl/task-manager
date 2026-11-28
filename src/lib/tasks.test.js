import { describe, expect, it } from 'vitest'
import { countByView, createTask, selectTasks, tasksReducer, todayProgress } from './tasks'

const TODAY = '2026-03-10'

function task(overrides) {
  return { ...createTask({ title: 'task' }), ...overrides }
}

describe('tasksReducer', () => {
  it('adds new tasks to the top', () => {
    const a = task({ title: 'a' })
    const b = task({ title: 'b' })
    const state = tasksReducer(tasksReducer([], { type: 'add', task: a }), { type: 'add', task: b })
    expect(state.map((t) => t.title)).toEqual(['b', 'a'])
  })

  it('toggles done and records when it was completed', () => {
    const a = task({})
    const now = new Date('2026-03-10T09:00:00Z')
    const [done] = tasksReducer([a], { type: 'toggle', id: a.id, now })
    expect(done.done).toBe(true)
    expect(done.completedAt).toBe(now.toISOString())

    const [undone] = tasksReducer([done], { type: 'toggle', id: a.id })
    expect(undone.done).toBe(false)
    expect(undone.completedAt).toBeNull()
  })

  it('updates only the matching task', () => {
    const a = task({ title: 'a' })
    const b = task({ title: 'b' })
    const state = tasksReducer([a, b], { type: 'update', id: b.id, changes: { priority: 'high' } })
    expect(state[0]).toBe(a)
    expect(state[1].priority).toBe('high')
  })

  it('restores a deleted task at its old position', () => {
    const [a, b, c] = [task({ title: 'a' }), task({ title: 'b' }), task({ title: 'c' })]
    const removed = tasksReducer([a, b, c], { type: 'remove', id: b.id })
    expect(removed).toEqual([a, c])
    const restored = tasksReducer(removed, { type: 'restore', task: b, index: 1 })
    expect(restored).toEqual([a, b, c])
  })

  it('moves a task onto another task', () => {
    const [a, b, c] = [task({ title: 'a' }), task({ title: 'b' }), task({ title: 'c' })]
    const state = tasksReducer([a, b, c], { type: 'move', id: c.id, overId: a.id })
    expect(state.map((t) => t.title)).toEqual(['c', 'a', 'b'])
  })

  it('clears completed tasks', () => {
    const state = tasksReducer([task({ done: true }), task({ title: 'open' })], { type: 'clearCompleted' })
    expect(state.map((t) => t.title)).toEqual(['open'])
  })

  it('throws on unknown actions', () => {
    expect(() => tasksReducer([], { type: 'nope' })).toThrow('unknown action')
  })
})

describe('views', () => {
  const overdue = task({ title: 'overdue', due: '2026-03-08' })
  const overdueDone = task({ title: 'overdue done', due: '2026-03-08', done: true })
  const dueToday = task({ title: 'today', due: TODAY })
  const doneToday = task({ title: 'done today', due: TODAY, done: true, completedAt: '2026-03-10T08:00:00Z' })
  const later = task({ title: 'later', due: '2026-03-15', priority: 'low' })
  const soon = task({ title: 'soon', due: '2026-03-11' })
  const soonHigh = task({ title: 'soon high', due: '2026-03-11', priority: 'high' })
  const noDate = task({ title: 'no date' })
  const all = [overdue, overdueDone, dueToday, doneToday, later, soon, soonHigh, noDate]

  const titles = (view, query) => selectTasks(all, { view, query, todayIso: TODAY }).map((t) => t.title)

  it('today shows due-today and open overdue tasks, finished ones last', () => {
    expect(titles('today')).toEqual(['overdue', 'today', 'done today'])
  })

  it('upcoming is sorted by date, then priority', () => {
    expect(titles('upcoming')).toEqual(['soon high', 'soon', 'later'])
  })

  it('all shows every open task', () => {
    expect(titles('all')).toEqual(['overdue', 'today', 'later', 'soon', 'soon high', 'no date'])
  })

  it('completed shows only finished tasks', () => {
    expect(titles('completed')).toEqual(['done today', 'overdue done'])
  })

  it('search is case-insensitive', () => {
    expect(titles('all', 'SOON')).toEqual(['soon', 'soon high'])
  })

  it('counts open tasks per view', () => {
    expect(countByView(all, TODAY)).toEqual({ today: 2, upcoming: 3, all: 6, completed: 0 })
  })

  it('reports progress for today', () => {
    expect(todayProgress(all, TODAY)).toEqual({ done: 1, total: 3 })
  })
})
