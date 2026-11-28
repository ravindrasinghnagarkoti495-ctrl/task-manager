import { VIEWS } from '../lib/tasks'

const ICONS = {
  today: 'M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.5 1.5M16.5 16.5L18 18M6 18l1.5-1.5M16.5 7.5L18 6M12 8a4 4 0 100 8 4 4 0 000-8z',
  upcoming: 'M4 7h16M4 7v12h16V7M4 7l2-3h12l2 3M8 11h3M8 15h6',
  all: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  completed: 'M5 12l4 4L19 6',
}

export default function Sidebar({ view, counts, onChange, theme, onToggleTheme }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand__logo" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M6 12.5l4 4 8-9" />
          </svg>
        </span>
        <span className="brand__name">Tasks</span>
      </div>

      <nav className="views" aria-label="Views">
        {VIEWS.map((v, i) => (
          <button
            key={v.id}
            type="button"
            className={`view ${view === v.id ? 'view--active' : ''}`}
            aria-current={view === v.id ? 'page' : undefined}
            onClick={() => onChange(v.id)}
            title={`${v.label} (${i + 1})`}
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
      </div>
    </aside>
  )
}
