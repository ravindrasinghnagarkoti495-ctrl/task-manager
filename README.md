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
- **quick add.** Type `Pay rent !high @friday @6pm` and it becomes a high-priority task due Friday at 6 pm
- **reminders.** When a task's time comes and it's still not done, you hear a soft chime, get a
  system notification and see an alert with **Mark done** / **Snooze 10 min**
- double-click a task to rename it; click its priority, date or time chip for a small menu to change them
- drag tasks to reorder them
- delete with **undo** (5 seconds)
- search
- keyboard shortcuts
- light and dark mode (follows your system setting by default)
- the sidebar folds into the logo button and opens when you hover it
- installable as an app on laptop and phone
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
| `@6pm`, `@7:30am`, `@18:00` | reminder time. Without a date it means today, or tomorrow if that time has already passed |

For example, `Book flights @fri @10am !h` gives you "Book flights", high priority, due Friday with a reminder at 10 am.
Anything that doesn't match, like an email address or `@frisbee`, stays part of the title.

Tasks added while you're in **Today** are due today by default, and tasks added in
**Upcoming** are due tomorrow, so a new task always shows up in the list you're looking at.

## Reminders

1. Click **Turn on reminders** at the top and allow notifications when the browser asks.
2. Give a task a time, either while typing (`@6pm`) or by clicking the 🔔 **Add time** chip on it
   and picking 9 am / 12 pm / 6 pm / 9 pm or a custom time.
   A task with only a date reminds you at 9 am that day.
3. When the time comes and the task isn't done, three things happen: a soft chime plays, a
   system notification pops up (even if the tab is in the background), and an alert card shows
   in the app with **Mark done** and **Snooze 10 min**.

Changing a task's date or time sets up a new reminder. If the app was closed for a long time,
reminders older than 12 hours are skipped instead of all going off at once.

**One limitation:** there's no server, so reminders only work while the app is open somewhere,
in a browser tab (background is fine) or as an installed app. If the browser is fully closed,
nothing can ring. Real push notifications would need a small backend, which is on the list below.

### Installing it

- **Laptop (Chrome / Edge / Brave):** click the install icon in the address bar.
- **Android (Chrome):** menu → *Add to Home screen*.
- **iPhone (Safari):** Share → *Add to Home Screen*. iOS only allows notifications for apps
  added to the home screen (iOS 16.4+).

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
    Reminders.jsx            "turn on reminders" button and the alert cards
  hooks/
    usePersistentReducer.js  useReducer + localStorage
    useTheme.js              light / dark mode
    useReminders.js          checks for due reminders, plays the chime, shows notifications
  lib/
    tasks.js                 reducer and the filtering/sorting for each view
    quickAdd.js              turns "Pay rent !high @friday" into a task
    dates.js                 small date helpers
    reminders.js             when each task should remind you
    sound.js                 the chime, generated with the Web Audio API
public/
  sw.js                      service worker (notifications on phones, install)
  manifest.webmanifest       app name, colours and icons for installing
```

A few decisions:

- **All state changes go through one reducer** (`lib/tasks.js`). Components only dispatch
  actions like `toggle` or `move`. The logic is plain JavaScript, so most of it is tested
  without rendering anything.
- **Dates are stored as `YYYY-MM-DD` strings**, not timestamps. A task due "today" stays due
  today regardless of the time or timezone, and the strings sort correctly as text.
- **Undo instead of "are you sure?" dialogs.** Deleting is instant, and the deleted task
  plus its old position are kept for a few seconds so it can be put back exactly where it was.
- **The chime is generated, not a sound file.** Three notes made with the Web Audio API, so
  there's nothing extra to download. Browsers only allow sound after you've clicked something
  on the page once, so the audio is unlocked on the first click.
- **No libraries beyond React.** Drag and drop uses the browser's built-in drag events, and
  the styling is plain CSS with variables for the two themes.

## Tests

43 tests with Vitest and Testing Library: the reducer, the view filters, the quick-add
parser (dates and times), reminder timing, plus the main flows in the UI (adding, completing,
editing, searching, undoing a delete, saving between visits, keyboard shortcuts, reminder
alerts with snooze and mark done).

```bash
npm test
```

Every push runs the tests and deploys the app to GitHub Pages.

## Ideas for later

- [ ] recurring tasks (every Monday, every month)
- [ ] sub-tasks
- [ ] tags / projects
- [ ] sync across devices
- [ ] push notifications from a small backend, so reminders work with the browser closed
