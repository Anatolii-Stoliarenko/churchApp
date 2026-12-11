# Booking system

**Polska wersja**: see [README.pl.md](README.pl.md)

## About

ChurchApp is a web app for booking parish rooms. Anyone can browse the schedule; logged-in users book rooms,
administrators and moderators approve, edit and delete reservations.

## Features

- **Schedule** – day view of all rooms × hours, week navigation, details panel (bottom sheet on phones).
  Click a free slot to start a booking for that room and time.
- **Booking wizard** – time → rooms → details, live conflict check, several rooms at once,
  weekly repeat (administrators).
- **List** – search, date ranges, filters by room, type, status and "only mine", grouped by day.
- **Users (admin)** – people derived from reservations; account actions wait for API support.
- **Settings** – light / dark / system theme, five accent colours, Polish / English. Saved in the browser.
- **Responsive** – desktop header navigation, mobile bottom navigation.

## Tech

Angular 22 (standalone, signals, zoneless), NgRx 22, RxJS, TypeScript 6, SCSS with CSS variables (no UI library).

## Running

Node.js 22+ is required.

```bash
npm install
npm start              # dev build against the deployed API
npm run start:mock     # no backend needed – test data in localStorage
npm run start:localhost # API at http://localhost:3000
npm run build          # production build into dist/res-app
```

## Test data (mock mode)

`npm run start:mock` replaces the API with an in-browser fake that answers the same endpoints
(`login`, `register`, `reservations`). Data is seeded relative to today and kept in `localStorage`;
"Settings → Test data · reset" restores the seed.

| Account | Role |
|---------|------|
| admin@test.local | admin |
| moderator@test.local | moderator |
| user@test.local | user |

All test accounts use the password `test1234`.

## Structure

```plaintext
src/app/
├── auth/            login & register page, admin page, guards, auth store
├── core/
│   ├── i18n/        translations (pl, en), translate pipes, title strategy
│   ├── layout/      header, bottom navigation, settings menu, toasts
│   ├── mocks/       test database and mock backend interceptor
│   ├── theme/       theme & accent service
│   ├── ui/          icons, confirm dialog
│   └── utils/       date, text and error helpers
├── reservations/
│   ├── components/  day grid, week strip, reservation details
│   ├── pages/       schedule, booking, list
│   ├── services/    API calls, conflict checks, permissions
│   └── store/       reservations store
└── shared/store/    root reducers and effects
```

Work in progress and backend requirements: [docs/PROGRESS.md](docs/PROGRESS.md).
