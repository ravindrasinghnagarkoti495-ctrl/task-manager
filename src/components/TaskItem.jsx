import { useEffect, useRef, useState } from 'react'
import { formatDue } from '../lib/dates'
import { formatTime } from '../lib/reminders'
import { BellIcon } from './Reminders'

const PRIORITIES = ['low', 'medium', 'high']

export default function TaskItem({
  task,
  todayIso,
  draggable,
  dragging,
  onToggle,
  onUpdate,
  onDelete,
  onDragStart,
  onDragEnter,
  onDragEnd,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(task.title)
  const inputRef = useRef(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  function save() {
    const title = draft.trim()
    if (title && title !== task.title) onUpdate({ title })
    else setDraft(task.title)
    setEditing(false)
  }

  function cyclePriority() {
    const next = PRIORITIES[(PRIORITIES.indexOf(task.priority) + 1) % PRIORITIES.length]
    onUpdate({ priority: next })
  }

  const overdue = !task.done && task.due && task.due < todayIso
  const classes = ['task', task.done && 'task--done', dragging && 'task--dragging'].filter(Boolean).join(' ')

  return (
    <li
      className={classes}
      data-priority={task.priority}
      draggable={draggable && !editing}
      onDragStart={onDragStart}
      onDragEnter={onDragEnter}
      onDragOver={(e) => draggable && e.preventDefault()}
      onDragEnd={onDragEnd}
    >
      <label className="check">
        <input type="checkbox" checked={task.done} onChange={onToggle} aria-label={`Mark "${task.title}" as done`} />
        <span className="check__box" aria-hidden="true" />
      </label>

      <div className="task__body">
        {editing ? (
          <input
            ref={inputRef}
            className="task__edit"
            value={draft}
            aria-label="Edit task"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
              if (e.key === 'Escape') {
                setDraft(task.title)
                setEditing(false)
              }
            }}
          />
        ) : (
          <span className="task__title" onDoubleClick={() => setEditing(true)} title="Double-click to edit">
            {task.title}
          </span>
        )}

        <div className="task__meta">
          <button
            type="button"
            className={`chip chip--${task.priority} chip--button`}
            onClick={cyclePriority}
            aria-label={`Priority: ${task.priority}. Click to change`}
            title="Change priority"
          >
            {task.priority}
          </button>
          <label className={`chip chip--date ${overdue ? 'chip--overdue' : ''}`}>
            {task.due ? formatDue(task.due) : 'No date'}
            <input
              type="date"
              value={task.due ?? ''}
              aria-label="Due date"
              onChange={(e) => onUpdate({ due: e.target.value || null })}
            />
          </label>
          {task.due && !task.done && (
            <label className={`chip chip--date chip--time ${task.time ? '' : 'chip--empty'}`}>
              <BellIcon />
              {task.time ? formatTime(task.time) : 'Add time'}
              <input
                type="time"
                value={task.time ?? ''}
                aria-label="Reminder time"
                onChange={(e) => onUpdate({ time: e.target.value || null })}
              />
            </label>
          )}
        </div>
      </div>

      <div className="task__actions">
        <button type="button" className="icon-btn" onClick={() => setEditing(true)} aria-label={`Edit "${task.title}"`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16v4z" />
          </svg>
        </button>
        <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Delete "${task.title}"`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
          </svg>
        </button>
      </div>
    </li>
  )
}
