// All task state changes go through this reducer, so the UI never mutates tasks directly
// and the logic can be tested without rendering anything.

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

function newId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function createTask({ title, priority = 'medium', due = null, time = null }, now = new Date()) {
  return {
    id: newId(),
    title: title.trim(),
    priority,
    due,
    time,
    done: false,
    createdAt: now.toISOString(),
    completedAt: null,
    remindedAt: null,
    snoozeUntil: null,
  }
}

export function tasksReducer(tasks, action) {
  switch (action.type) {
    case 'add':
      return [action.task, ...tasks]

    case 'toggle':
      return tasks.map((t) =>
        t.id === action.id
          ? { ...t, done: !t.done, completedAt: t.done ? null : (action.now ?? new Date()).toISOString() }
          : t,
      )

    case 'update': {
      // a new date or time means a new reminder
      const reschedule = 'due' in action.changes || 'time' in action.changes
      return tasks.map((t) =>
        t.id === action.id
          ? { ...t, ...action.changes, ...(reschedule ? { remindedAt: null, snoozeUntil: null } : {}) }
          : t,
      )
    }

    case 'reminded': {
      const at = (action.now ?? new Date()).toISOString()
      return tasks.map((t) => (action.ids.includes(t.id) ? { ...t, remindedAt: at } : t))
    }

    case 'snooze':
      return tasks.map((t) =>
        t.id === action.id ? { ...t, snoozeUntil: action.until.toISOString(), remindedAt: null } : t,
      )

    case 'remove':
      return tasks.filter((t) => t.id !== action.id)

    case 'restore': {
      // put a deleted task back where it was (used by undo)
      const next = [...tasks]
      next.splice(Math.min(action.index, next.length), 0, action.task)
      return next
    }

    case 'move': {
      const from = tasks.findIndex((t) => t.id === action.id)
      const to = tasks.findIndex((t) => t.id === action.overId)
      if (from === -1 || to === -1 || from === to) return tasks
      const next = [...tasks]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    }

    case 'clearCompleted':
      return tasks.filter((t) => !t.done)

    default:
      throw new Error(`unknown action: ${action.type}`)
  }
}

// --- views -----------------------------------------------------------------

export const VIEWS = [
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'all', label: 'All tasks' },
  { id: 'completed', label: 'Completed' },
]

function inView(task, view, todayIso) {
  switch (view) {
    case 'today':
      // due today (done or not) plus anything overdue that's still open
      return task.due === todayIso || (!task.done && task.due !== null && task.due < todayIso)
    case 'upcoming':
      return !task.done && task.due !== null && task.due > todayIso
    case 'all':
      return !task.done
    case 'completed':
      return task.done
    default:
      return true
  }
}

export function selectTasks(tasks, { view, query = '', todayIso }) {
  const q = query.trim().toLowerCase()
  const list = tasks.filter((t) => inView(t, view, todayIso) && (!q || t.title.toLowerCase().includes(q)))

  if (view === 'upcoming') {
    return [...list].sort((a, b) => a.due.localeCompare(b.due) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
  }
  if (view === 'completed') {
    return [...list].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  }
  if (view === 'today') {
    // open tasks first, finished ones sink to the bottom; otherwise keep the user's order
    return [...list].sort((a, b) => Number(a.done) - Number(b.done))
  }
  return list
}

export function countByView(tasks, todayIso) {
  return Object.fromEntries(VIEWS.map((v) => [v.id, tasks.filter((t) => inView(t, v.id, todayIso) && !t.done).length]))
}

export function todayProgress(tasks, todayIso) {
  const list = tasks.filter((t) => inView(t, 'today', todayIso))
  return { done: list.filter((t) => t.done).length, total: list.length }
}
