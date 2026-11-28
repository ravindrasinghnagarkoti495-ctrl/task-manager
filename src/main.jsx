import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { addDays, today } from './lib/dates'
import { createTask } from './lib/tasks'
import './index.css'

// A few example tasks so the app doesn't look empty the first time someone opens it.
// They're only used when nothing is saved yet.
function sampleTasks() {
  const t = today()
  const done = (task) => ({ ...task, done: true, completedAt: new Date().toISOString() })
  return [
    createTask({ title: 'Deploy to staging', priority: 'high', due: t, time: '18:00' }),
    done(createTask({ title: 'Write unit tests', due: t })),
    done(createTask({ title: 'Fix dashboard layout', due: t })),
    done(createTask({ title: 'Review API endpoints', priority: 'high', due: t })),
    createTask({ title: 'Prepare sprint demo', priority: 'high', due: addDays(t, 2) }),
    createTask({ title: 'Read chapter 5 of DDIA', priority: 'low', due: addDays(t, 1) }),
    createTask({ title: 'Renew gym membership', priority: 'low' }),
  ]
}

// The service worker is what lets reminders show as real notifications on phones,
// and makes the app installable.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App seed={sampleTasks()} />
  </StrictMode>,
)
