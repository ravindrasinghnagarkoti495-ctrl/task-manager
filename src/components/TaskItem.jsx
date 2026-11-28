import { useEffect, useRef, useState } from 'react'
import { addDays, formatDue } from '../lib/dates'
import { formatTime } from '../lib/reminders'
import { BellIcon } from './Reminders'

const PRIORITIES = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
]

const QUICK_TIMES = ['09:00', '12:00', '18:00', '21:00']

function Chevron() {
  return (
    <svg className="chip__chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 10l5 5 5-5" />
    </svg>
  )
}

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
  // which little menu is open under the chips: 'priority' | 'date' | 'time' | null
  const [menu, setMenu] = useState(null)
  const inputRef = useRef(null)
  const metaRef = useRef(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  // close the menu on Esc or a click anywhere else
  useEffect(() => {
    if (!menu) return undefined
    function onKey(e) {
      if (e.key === 'Escape') setMenu(null)
    }
    function onPointer(e) {
      if (!metaRef.current?.contains(e.target)) setMenu(null)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [menu])

  function save() {
    const title = draft.trim()
    if (title && title !== task.title) onUpdate({ title })
    else setDraft(task.title)
    setEditing(false)
  }

  function toggleMenu(name) {
    setMenu((current) => (current === name ? null : name))
  }

  function choose(changes) {
    onUpdate(changes)
    setMenu(null)
  }

  const overdue = !task.done && task.due && task.due < todayIso
  const classes = ['task', task.done && 'task--done', dragging && 'task--dragging', menu && 'task--menu-open']
    .filter(Boolean)
    .join(' ')

  return (
    <li
      className={classes}
      data-priority={task.priority}
      draggable={draggable && !editing && !menu}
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

        <div className="task__meta" ref={metaRef}>
          {/* priority */}
          <div className="chip-wrap">
            <button
              type="button"
              className={`chip chip--${task.priority} chip--button`}
              onClick={() => toggleMenu('priority')}
              aria-label={`Priority: ${task.priority}. Click to change`}
              aria-expanded={menu === 'priority'}
            >
              {task.priority}
              <Chevron />
            </button>
            {menu === 'priority' && (
              <div className="menu" role="menu" aria-label="Priority">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={task.priority === p.id}
                    className="menu__item"
                    onClick={() => choose({ priority: p.id })}
                  >
                    <span className={`menu__dot menu__dot--${p.id}`} />
                    {p.label}
                    {task.priority === p.id && <span className="menu__tick">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* date */}
          <div className="chip-wrap">
            <button
              type="button"
              className={`chip chip--date chip--button ${overdue ? 'chip--overdue' : ''} ${task.due ? '' : 'chip--empty'}`}
              onClick={() => toggleMenu('date')}
              aria-label={`Due date: ${task.due ? formatDue(task.due) : 'none'}. Click to change`}
              aria-expanded={menu === 'date'}
            >
              {task.due ? formatDue(task.due) : 'Add date'}
              <Chevron />
            </button>
            {menu === 'date' && (
              <div className="menu" role="menu" aria-label="Due date">
                {[
                  ['Today', todayIso],
                  ['Tomorrow', addDays(todayIso, 1)],
                  ['Next week', addDays(todayIso, 7)],
                ].map(([label, value]) => (
                  <button
                    key={label}
                    type="button"
                    role="menuitemradio"
                    aria-checked={task.due === value}
                    className="menu__item"
                    onClick={() => choose({ due: value })}
                  >
                    {label}
                    <span className="menu__hint">{formatDue(value).replace(/^(Today|Tomorrow)$/, '')}</span>
                    {task.due === value && <span className="menu__tick">✓</span>}
                  </button>
                ))}
                <label className="menu__field">
                  <span>Pick a date</span>
                  <input
                    type="date"
                    value={task.due ?? ''}
                    aria-label="Pick a due date"
                    onChange={(e) => e.target.value && choose({ due: e.target.value })}
                  />
                </label>
                {task.due && (
                  <button
                    type="button"
                    role="menuitem"
                    className="menu__item menu__item--muted"
                    onClick={() => choose({ due: null, time: null })}
                  >
                    No date
                  </button>
                )}
              </div>
            )}
          </div>

          {/* time / reminder */}
          {task.due && !task.done && (
            <div className="chip-wrap">
              <button
                type="button"
                className={`chip chip--date chip--time chip--button ${task.time ? '' : 'chip--empty'}`}
                onClick={() => toggleMenu('time')}
                aria-label={`Reminder time: ${task.time ? formatTime(task.time) : 'none'}. Click to change`}
                aria-expanded={menu === 'time'}
              >
                <BellIcon />
                {task.time ? formatTime(task.time) : 'Add time'}
                <Chevron />
              </button>
              {menu === 'time' && (
                <div className="menu" role="menu" aria-label="Reminder time">
                  {QUICK_TIMES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={task.time === value}
                      className="menu__item"
                      onClick={() => choose({ time: value })}
                    >
                      {formatTime(value)}
                      {task.time === value && <span className="menu__tick">✓</span>}
                    </button>
                  ))}
                  <label className="menu__field">
                    <span>Custom</span>
                    <input
                      type="time"
                      value={task.time ?? ''}
                      aria-label="Pick a reminder time"
                      onChange={(e) => e.target.value && onUpdate({ time: e.target.value })}
                    />
                  </label>
                  {task.time && (
                    <button
                      type="button"
                      role="menuitem"
                      className="menu__item menu__item--muted"
                      onClick={() => choose({ time: null })}
                    >
                      Remove time
                    </button>
                  )}
                </div>
              )}
            </div>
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
