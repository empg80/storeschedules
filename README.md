# Store Schedules

Store Schedules is a web application for managing a retail team's work schedules.
It lets you manage employees, plan shifts, and track vacations and absences in a simple, visual interface.

## Demo

Live demo: https://storeschedules.netlify.app/

## Features

- Employee management (name, role, weekly base hours — half hours allowed, e.g. 17.5 — and working days per week)
- Daily timeline and weekly view of shifts per employee
- Shift templates (one-click shifts, including split shifts) editable in the Team tab
- Copy last week's shifts into the current week (skips holidays, absences and overlaps; can be undone)
- Copy a shift and paste it on another day or employee
- Edit a shift by clicking its time on the timeline
- Blocked hours per employee (weekly or on a specific date): shifts can't be added, pasted or copied into them
- Minimum staffing check: warns about time slots with fewer people than required during opening hours
- Send each employee their weekly schedule via WhatsApp
- Overlap, holiday and absence checks when adding shifts
- Hours summary per day, week and month (a vacation day counts as weekly base / working days)
- Notes per day and per employee, and global notes per day
- Store holidays (with CSV import/export) and one-click official holidays (Andalusia 2027, Seville)
- Vacation and absence tracking with colored days, date ranges and yearly vacation balance
- Local data persistence using `localStorage`
- Automatic backup to a JSON file on the computer (Chrome/Edge), with a weekly reminder to download a copy in other browsers
- Import and export all data as a JSON file
- Customizable name, logo and accent color (soft, eye-friendly palette by default)
- Light, dark or automatic theme (follows the system setting); printing always uses the light theme

## Tech Stack

- **Frontend:** React 19 + Vite
- **Language:** JavaScript (JSX)
- **Tests:** Vitest
- **Hosting:** Netlify (continuous deployment from GitHub)

## Getting Started

### Prerequisites

- Node.js (LTS version recommended)
- npm

### Installation

```bash
git clone https://github.com/empg80/storeschedules.git
cd storeschedules
npm install
```

### Development

```bash
npm run dev     # development server (usually http://localhost:5173)
npm run lint    # ESLint
npm test        # unit tests (hours and date calculations)
```

### Production build

```bash
npm run build   # output in dist/
npm run preview # preview the production build
```

## Deployment

Deployed on Netlify with continuous deployment from GitHub:

- Build command: `npm run build`
- Publish directory: `dist`

Every push to the `main` branch triggers a new deployment.

## Data Management

Data is stored in the browser (`localStorage`), so it stays on the device and is lost if the browser data is cleared.
Turn on **automatic backup** (💾 button) to save every change to a JSON file on the computer (Chrome/Edge; put it in a cloud-synced folder for extra safety). In other browsers, use **Export** regularly — the app reminds you weekly. **Import** replaces the current data after confirmation.

Absence types are Vacation, Leave (permiso), Justified absence and Unjustified absence.
Medical reasons are intentionally not recorded (health data is a special category under GDPR);
old "sick leave" entries are migrated automatically to "Justified absence".

## License

This project is for personal and educational use.
Feel free to fork it and adapt it for your own store or team.
