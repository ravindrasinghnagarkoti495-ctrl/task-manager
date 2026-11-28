import { useEffect, useRef, useState } from 'react'
import { ReminderAlerts, ReminderToggle } from './components/Reminders'
import Sidebar from './components/Sidebar'
import TaskInput from './components/TaskInput'
import TaskItem from './components/TaskItem'
import { usePersistentReducer } from './hooks/usePersistentReducer'
import { useReminders } from './hooks/useReminders'
import { useTheme } from './hooks/useTheme'
import { addDays, formatLongDate, today } from './lib/dates'
import { VIEWS, countByView, createTask, selectTasks, tasksReducer, todayProgress } from './lib/tasks'

const EMPTY_TEXT = {
  today: ['Nothing due today', 'Enjoy the free time, or add something above.'],
  upcoming: ['Nothing planned yet', 'Add a date with @tomorrow or @friday.'],
  all: ['All clear', 'No open tasks. Add one above.'],
  completed: ['Nothing finished yet', 'Completed tasks show up here.'],
}

const UNDO_MS = 5000

function subtitle(view, open) {
  const tasks = `${open} task${open === 1 ? '' : 's'}`
  if (view === 'today') return open ? `${tasks} left for today` : 'Nothing left for today'
  if (view === 'upcoming') return open ? `${tasks} coming up` : 'Your week looks clear'
  if (view === 'completed') return 'Everything you have finished'
  return open ? `${tasks} open` : 'No open tasks'
}

const RING = 2 * Math.PI * 26

function Progress({ done, total }) {
  const pct = done / total
  const finished = done === total
  return (
    <section className={`progress ${finished ? 'progress--done' : ''}`} aria-label="Today's progress">
      <div
        className="ring"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle className="ring__track" cx="32" cy="32" r="26" />
          <circle
            className="ring__fill"
            cx="32"
            cy="32"
            r="26"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - pct)}
          />
        </svg>
        <span className="ring__pct">{Math.round(pct * 100)}%</span>
      </div>
      <div className="progress__info">
        <span className="progress__title">
          {finished ? 'All done for today' : 'Keep going'}
          {finished && (
            <svg className="progress__icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
              <path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
              <path d="M5.5 15l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
            </svg>
          )}
        </span>
        <span className="progress__sub">
          {done} of {total} tasks done
        </span>
      </div>
      <div className="progress__bar" aria-hidden="true">
        <span style={{ width: `${pct * 100}%` }} />
      </div>
    </section>
  )
}

export default function App({ seed = [], storageKey = 'task-manager:tasks' }) {
  const [tasks, dispatch] = usePersistentReducer(tasksReducer, storageKey, seed)
  const [view, setView] = useState('today')
  const [query, setQuery] = useState('')
  const [deleted, setDeleted] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, toggleTheme] = useTheme()
  const reminders = useReminders(tasks, dispatch)
  const inputRef = useRef(null)
  const searchRef = useRef(null)

  const todayIso = today()
  const visible = selectTasks(tasks, { view, query, todayIso })
  const counts = countByView(tasks, todayIso)
  const progress = todayProgress(tasks, todayIso)
  const canReorder = (view === 'all' || view === 'today') && !query

  // keyboard shortcuts
  useEffect(() => {
    function onKey(e) {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      if (e.key === 'Escape' && typing) {
        e.target.blur()
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'n') {
        e.preventDefault()
        inputRef.current?.focus()
      } else if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (/^[1-4]$/.test(e.key)) {
        setView(VIEWS[Number(e.key) - 1].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // the undo toast goes away on its own
  useEffect(() => {
    if (!deleted) return undefined
    const timer = setTimeout(() => setDeleted(null), UNDO_MS)
    return () => clearTimeout(timer)
  }, [deleted])

  // a task added while looking at Today / Upcoming should actually show up there
  const defaultDue = view === 'today' ? todayIso : view === 'upcoming' ? addDays(todayIso, 1) : null

  function addTask(parsed) {
    dispatch({ type: 'add', task: createTask({ ...parsed, due: parsed.due ?? defaultDue }) })
  }

  function deleteTask(task) {
    setDeleted({ task, index: tasks.indexOf(task) })
    dispatch({ type: 'remove', id: task.id })
  }

  function undoDelete() {
    dispatch({ type: 'restore', task: deleted.task, index: deleted.index })
    setDeleted(null)
  }

  const viewLabel = VIEWS.find((v) => v.id === view).label
  const openCount = visible.filter((t) => !t.done).length
  const completedCount = tasks.filter((t) => t.done).length

  return (
    <div className={`app ${sidebarOpen ? 'app--sidebar-open' : ''}`}>
      <Sidebar
        view={view}
        counts={counts}
        onChange={setView}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenChange={setSidebarOpen}
      />

      <main className="main">
        <header className="header">
          <div>
            <p className="eyebrow">{formatLongDate()}</p>
            <h1>{viewLabel}</h1>
            <p className="subtitle">{subtitle(view, openCount)}</p>
          </div>
          <div className="header__tools">
            <ReminderToggle permission={reminders.permission} onEnable={reminders.enable} />
            <input
              ref={searchRef}
              className="search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks"
              aria-label="Search tasks"
            />
          </div>
        </header>

        {view === 'today' && progress.total > 0 && <Progress done={progress.done} total={progress.total} />}

        {view !== 'completed' && <TaskInput ref={inputRef} onAdd={addTask} placeholderDue={defaultDue} />}

        {visible.length > 0 ? (
          <ul className="tasks" aria-label={`${viewLabel} tasks`}>
            {visible.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                todayIso={todayIso}
                draggable={canReorder}
                dragging={draggingId === task.id}
                onToggle={() => dispatch({ type: 'toggle', id: task.id })}
                onUpdate={(changes) => dispatch({ type: 'update', id: task.id, changes })}
                onDelete={() => deleteTask(task)}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move'
                  setDraggingId(task.id)
                }}
                onDragEnter={() => {
                  if (draggingId && draggingId !== task.id) {
                    dispatch({ type: 'move', id: draggingId, overId: task.id })
                  }
                }}
                onDragEnd={() => setDraggingId(null)}
              />
            ))}
          </ul>
        ) : (
          <div className="empty">
            <svg className="empty__leaf" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M10 38C10 20 22 10 40 8c-1 18-11 30-28 30z" />
              <path d="M10 38l16-16" />
            </svg>
            <p className="empty__title">{query ? 'No matches' : EMPTY_TEXT[view][0]}</p>
            <p className="empty__hint">{query ? `Nothing matches "${query}".` : EMPTY_TEXT[view][1]}</p>
          </div>
        )}

        {view === 'completed' && completedCount > 0 && (
          <button type="button" className="btn btn--ghost clear-btn" onClick={() => dispatch({ type: 'clearCompleted' })}>
            Clear completed
          </button>
        )}
      </main>

      <ReminderAlerts
        alerts={reminders.alerts}
        onDone={(id) => {
          dispatch({ type: 'toggle', id })
          reminders.dismiss(id)
        }}
        onSnooze={(id, until) => {
          dispatch({ type: 'snooze', id, until })
          reminders.dismiss(id)
        }}
        onDismiss={reminders.dismiss}
      />

      {deleted && (
        <div className="toast" role="status">
          <span>Task deleted</span>
          <button type="button" onClick={undoDelete}>
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
