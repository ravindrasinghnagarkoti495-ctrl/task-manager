# Task Manager

[![Test and deploy](https://github.com/ravindrasinghnagarkoti495-ctrl/task-manager/actions/workflows/deploy.yml/badge.svg)](https://github.com/ravindrasinghnagarkoti495-ctrl/task-manager/actions/workflows/deploy.yml)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

A small, focused task manager for organising the day. Built with React, no backend and no
sign-up. Your tasks stay in your browser.

**Live demo:** https://ravindrasinghnagarkoti495-ctrl.github.io/task-manager/

I wanted something simpler than the big to-do apps: a list for today, a list for what's
coming up, and a fast way to add things without clicking through date pickers.

## Features

- **Today / Upcoming / All / Completed** views, with a progress bar for the day
- **quick add.** Type `Pay rent !high @friday` and it becomes a high-priority task due Friday
- double-click a task to rename it, click the priority or date chip to change them
- drag tasks to reorder them
- delete with **undo** (5 seconds)
- search
- keyboard shortcuts
- light and dark mode (follows your system setting by default)
- works on mobile
- everything is saved in `localStorage`, so it's still there after a refresh

## Quick add syntax

Write the task as normal and add any of these anywhere in the text:

| You type | Meaning |
|---|---|
| `!high` / `!h` | high priority |
| `!low` / `!l` | low priority |
| `@today` | due today |
| `@tomorrow` / `@tmrw` | due tomorrow |
| `@mon` … `@sun` (or the full name) | the next Monday … Sunday |
| `@nextweek` | 7 days from today |
| `@2026-12-31` | a specific date |

For example, `Book flights @fri !h` gives you "Book flights", high priority, due Friday.
Anything that doesn't match, like an email address or `@frisbee`, stays part of the title.

Tasks added while you're in **Today** are due today by default, and tasks added in
**Upcoming** are due tomorrow, so a new task always shows up in the list you're looking at.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `n` | jump to the new task box |
| `/` | jump to search |
| `1` `2` `3` `4` | Today, Upcoming, All, Completed |
| `Enter` | add task / save edit |
| `Esc` | cancel edit, leave a text box |

## Running it locally

You need Node.js 18 or newer.

```bash
git clone https://github.com/ravindrasinghnagarkoti495-ctrl/task-manager.git
cd task-manager
npm install
npm run dev
```

Then open http://localhost:5173. The first time, a few example tasks are added so the app
doesn't look empty. Delete them or use **Clear completed**.

Other commands:

```bash
npm test          # run the tests once
npm run test:watch
npm run build     # production build in dist/
npm run preview   # serve the production build
```

## How it's put together

```
src/
  App.jsx                    layout, views, keyboard shortcuts, undo
  components/
    Sidebar.jsx              view switcher, theme toggle
    TaskInput.jsx            new task box with a live preview of the parsed date/priority
    TaskItem.jsx             one task: checkbox, inline edit, chips, drag handle
  hooks/
    usePersistentReducer.js  useReducer + localStorage
    useTheme.js              light / dark mode
  lib/
    tasks.js                 reducer and the filtering/sorting for each view
    quickAdd.js              turns "Pay rent !high @friday" into a task
    dates.js                 small date helpers
```

A few decisions:

- **All state changes go through one reducer** (`lib/tasks.js`). Components only dispatch
  actions like `toggle` or `move`. The logic is plain JavaScript, so most of it is tested
  without rendering anything.
- **Dates are stored as `YYYY-MM-DD` strings**, not timestamps. A task due "today" stays due
  today regardless of the time or timezone, and the strings sort correctly as text.
- **Undo instead of "are you sure?" dialogs.** Deleting is instant, and the deleted task
  plus its old position are kept for a few seconds so it can be put back exactly where it was.
- **No libraries beyond React.** Drag and drop uses the browser's built-in drag events, and
  the styling is plain CSS with variables for the two themes.

## Tests

29 tests with Vitest and Testing Library: the reducer, the view filters, the quick-add
parser and date helpers, plus the main flows in the UI (adding, completing, editing,
searching, undoing a delete, saving between visits, keyboard shortcuts).

```bash
npm test
```

Every push runs the tests and deploys the app to GitHub Pages.

## Ideas for later

- [ ] recurring tasks (every Monday, every month)
- [ ] sub-tasks
- [ ] tags / projects
- [ ] sync across devices
