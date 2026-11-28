import { forwardRef, useState } from 'react'
import { formatDue } from '../lib/dates'
import { parseQuickAdd } from '../lib/quickAdd'

const TaskInput = forwardRef(function TaskInput({ onAdd, placeholderDue }, ref) {
  const [text, setText] = useState('')
  const parsed = parseQuickAdd(text)
  const due = parsed.due ?? placeholderDue

  function submit(e) {
    e.preventDefault()
    if (!parsed.title) return
    onAdd(parsed)
    setText('')
  }

  return (
    <form className="task-input" onSubmit={submit}>
      <span className="task-input__plus" aria-hidden="true">+</span>
      <input
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder='Add a task… try "Pay rent !high @friday"'
        aria-label="New task"
        autoComplete="off"
      />
      {text.trim() && (
        <span className="task-input__preview" aria-live="polite">
          {parsed.priority !== 'medium' && (
            <span className={`chip chip--${parsed.priority}`}>{parsed.priority}</span>
          )}
          {due && <span className="chip">{formatDue(due)}</span>}
        </span>
      )}
      <button type="submit" className="btn btn--primary" disabled={!parsed.title}>
        Add
      </button>
    </form>
  )
})

export default TaskInput
