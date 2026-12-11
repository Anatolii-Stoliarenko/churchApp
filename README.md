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

Angular 22 (standalone, signals, zoneless), NgRx Signal Store (`@ngrx/signals` 22), RxJS, TypeScript 6, SCSS with CSS variables (no UI library).

## Running

Node.js 24 is required.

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
├── core/                 app-wide singletons
│   ├── api/              HTTP client, API types generated from the contract
│   ├── config/           storage keys
│   ├── i18n/             translations (pl, en), translate pipes, title strategy
│   ├── layout/           app shell: header with navigation, settings menu, toasts
│   ├── mocks/            test database and mock backend interceptor
│   ├── pwa/              install prompt, offline state, app updates
│   ├── services/         storage, logger, toasts
│   └── theme/            theme & accent service
├── shared/               reusable, no knowledge of features
│   ├── ui/
│   │   ├── atoms/        button, badge, avatar, icon, type dot
│   │   ├── molecules/    page header, segmented switch, status badge, type label, empty state
│   │   └── organisms/    confirm dialog
│   └── utils/            date, text and error helpers
├── features/
│   ├── auth/             login & register, users admin page, guards, `AuthStore` (session)
│   └── reservations/
│       ├── pages/        schedule, booking, list
│       ├── ui/           day grid, month calendar, day agenda, reservation row, week strip, reservation details
│       ├── services/     API calls, conflict checks, permissions
│       ├── store/        `ReservationsStore` (loaded months, saving, reload after changes)
│       └── models/
└── pages/                not found
```

Rules:

- UI follows atomic design: atoms → molecules → organisms → pages. A component only uses levels below it.
  Atoms and molecules reuse the classes from `src/styles/_components.scss`, so the look is defined in one place.
- `shared` never imports from `features`. Features use `core`, `shared` and the models, store and services of another feature (e.g. the session from `auth`), never its pages or UI. `core` wires features together only in the app shell and the mocks.
- State lives in signal stores (`signalStore`, `providedIn: 'root'`): state, computed values and methods in one place, no actions or reducers. HTTP calls stay in services (`ReservationsApiService`, `AuthService`); rules and queries over loaded data in `ReservationService`.
- Imports across areas use the aliases `@core/*`, `@shared/*` and `@features/*`; inside one area they stay relative.
- API types come from the backend contract (`reservation-api/openapi.yaml`). After a change there run `npm run api:types`
  (default source: the sibling `reservation-api` folder; a path or URL can be passed after `--`) and commit the generated file.

## Installable app (PWA)

Production builds include a service worker (`ngsw-config.json`) and `public/manifest.webmanifest`:
the app can be installed from the browser (button in the settings panel, on iOS: Share → Add to Home Screen),
starts without a connection and shows the last downloaded reservations (`GET /reservations`, network first, 7 days).
A bar under the header says when there is no connection or it is slow (2G reported by the browser, or API answers over 4 s).
Instructions per platform are on `/install` (link in the settings panel).
Cached API answers are removed on logout. A new version shows a window with “Reload” (or “Later”); it is checked hourly and when the app returns to the foreground.
The service worker is off in `ng serve`; to try it, build (`npm run build:mock`) and serve `dist/res-app/browser`.

Work in progress and backend requirements: [docs/PROGRESS.md](docs/PROGRESS.md).
