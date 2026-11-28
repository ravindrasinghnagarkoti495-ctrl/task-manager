import { useEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar'
import TaskInput from './components/TaskInput'
import TaskItem from './components/TaskItem'
import { usePersistentReducer } from './hooks/usePersistentReducer'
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

export default function App({ seed = [], storageKey = 'task-manager:tasks' }) {
  const [tasks, dispatch] = usePersistentReducer(tasksReducer, storageKey, seed)
  const [view, setView] = useState('today')
  const [query, setQuery] = useState('')
  const [deleted, setDeleted] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  const [theme, toggleTheme] = useTheme()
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
  const completedCount = tasks.filter((t) => t.done).length

  return (
    <div className="app">
      <Sidebar view={view} counts={counts} onChange={setView} theme={theme} onToggleTheme={toggleTheme} />

      <main className="main">
        <header className="header">
          <div>
            <p className="eyebrow">{formatLongDate()}</p>
            <h1>{viewLabel}</h1>
          </div>
          <input
            ref={searchRef}
            className="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
          />
        </header>

        {view === 'today' && progress.total > 0 && (
          <section className="progress" aria-label="Today's progress">
            <div className="progress__text">
              <span>{progress.done === progress.total ? 'All done for today 🎉' : 'Today'}</span>
              <span className="progress__count">
                {progress.done} / {progress.total}
              </span>
            </div>
            <div
              className="progress__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.done}
            >
              <span style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          </section>
        )}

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
