import { useEffect, useRef, useState } from 'react'
import { VIEWS } from '../lib/tasks'

const ICONS = {
  today: 'M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.5 1.5M16.5 16.5L18 18M6 18l1.5-1.5M16.5 7.5L18 6M12 8a4 4 0 100 8 4 4 0 000-8z',
  upcoming: 'M4 7h16M4 7v12h16V7M4 7l2-3h12l2 3M8 11h3M8 15h6',
  all: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  completed: 'M5 12l4 4L19 6',
}

// A tiny pause before closing so brushing past the edge doesn't snap it shut,
// short enough that it still feels instant.
const CLOSE_DELAY = 80

export default function Sidebar({ view, counts, onChange, theme, onToggleTheme, onOpenChange }) {
  const [open, setOpen] = useState(false)
  const closeTimer = useRef(null)
  const ref = useRef(null)

  function openNow() {
    clearTimeout(closeTimer.current)
    setOpen(true)
  }

  function closeSoon() {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY)
  }

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  useEffect(() => {
    onOpenChange?.(open)
  }, [open, onOpenChange])

  // Esc or a tap outside closes it (for keyboard and touch, where there's no hover)
  useEffect(() => {
    if (!open) return undefined
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    function onPointer(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <aside
      ref={ref}
      className={`sidebar ${open ? 'sidebar--open' : ''}`}
      onMouseEnter={openNow}
      onMouseLeave={closeSoon}
      onFocus={openNow}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) closeSoon()
      }}
    >
      <div className="brand">
        <button
          type="button"
          className="brand__logo"
          aria-label="Menu"
          aria-expanded={open}
          onClick={openNow}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12.5l4 4 8-9" />
          </svg>
          {counts.today > 0 && <span className="brand__badge">{counts.today}</span>}
        </button>
        <span className="brand__name">Tasks</span>
      </div>

      <div className="sidebar__panel">
        <nav className="views" aria-label="Views">
          {VIEWS.map((v, i) => (
            <button
              key={v.id}
              type="button"
              className={`view ${view === v.id ? 'view--active' : ''}`}
              aria-current={view === v.id ? 'page' : undefined}
              onClick={() => onChange(v.id)}
              title={`${v.label} (${i + 1})`}
              style={{ '--i': i }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[v.id]} />
              </svg>
              <span className="view__label">{v.label}</span>
              {v.id !== 'completed' && counts[v.id] > 0 && <span className="view__count">{counts[v.id]}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar__footer">
          <button type="button" className="theme-toggle" onClick={onToggleTheme}>
            {theme === 'dark' ? '☀︎ Light mode' : '☾ Dark mode'}
          </button>
          <dl className="shortcuts">
            <div>
              <dt>n</dt>
              <dd>new task</dd>
            </div>
            <div>
              <dt>/</dt>
              <dd>search</dd>
            </div>
            <div>
              <dt>1–4</dt>
              <dd>switch view</dd>
            </div>
          </dl>
          <p className="credit">
            Made by{' '}
            <a href="https://github.com/ravindrasinghnagarkoti495-ctrl" target="_blank" rel="noopener noreferrer">
              Ravindra Singh Nagarkoti
            </a>
          </p>
        </div>
      </div>
    </aside>
  )
}
