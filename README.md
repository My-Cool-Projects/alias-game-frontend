# alias-game-frontend

Real-time browser word-guessing game Alias for two teams.

Created from the official Vite template that the React documentation recommends
(`npm create vite@latest -- --template react-ts`).

## Environments

| Environment | What runs                                                               | Variables                                                                 |
| ----------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| local       | the dev server of Vite on your computer                                 | [.env.example](.env.example) → `.env`, only to change a default           |
| dev         | the built `dev` branch as files that the Nginx of the dev server serves | [docker/dev/.env.example](docker/dev/.env.example) → `docker/dev/.env`    |
| prod        | a released version as files that the Nginx of the server serves         | [docker/prod/.env.example](docker/prod/.env.example) → `docker/prod/.env` |

Every variable is explained in its template. Never commit a `.env`. None of
them gets into the built app, so one image works in every environment.

## Requirements

Local:

- Node.js 24.15 or newer (`.nvmrc` names the version in use) and npm 11.6 or newer.
- The backend, running on http://localhost:3000: see the README of the backend
  repository, `alias-game-backend`.
- Free port 5173, and 4173 for the end-to-end tests.
- Google Chrome, for the end-to-end tests only.

A server, dev or prod:

- Docker with Compose. Node.js is not needed.
- The backend, already running.
- Nginx with HTTPS, which serves the folder `WEB_ROOT` and passes the requests
  on: see [docker/README.md](docker/README.md#what-the-app-needs-from-nginx).
- A registry with the image of the app. Prod can also use an image built on the
  server; dev always asks the registry for the newest one.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173, where the links in the backend's emails lead
```

The dev and preview servers pass `/api` and `/socket.io` on to the backend, as
Nginx does on a server: the app calls its own origin only. The emails of a local
backend, with the links to activate an account, are in Mailpit,
http://localhost:8025.

To see the built app, run `npm run build && npm run preview`: it opens on
http://localhost:4173. The game socket works there only when `CORS_ORIGINS` of
the backend has that address.

## Run on a server

Dev and prod are published in the same way, each with its own folder in
`docker/`:

```bash
cp docker/prod/.env.example docker/prod/.env   # once; set the values
docker compose -f docker/prod/docker-compose.yml run --rm web
```

The container copies the files into `WEB_ROOT` and ends. Building the image and
going back to an earlier version: [docker/README.md](docker/README.md).

## Checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm test           # unit and component tests
npm run test:e2e   # builds the app and opens it in the installed Google Chrome
npm run test:game  # a full game of four players against the real backend, about 3 minutes
npm run build
```

What a change needs before a Pull Request is in [CONTRIBUTING.md](CONTRIBUTING.md).

### The full game

`npm run test:game` plays a whole game in four browsers, two of them of the size
of a phone: from the registration to the statistics, with a crash of the server in
the middle of a round. It needs Docker, Google Chrome and the backend repository
next to this one (or at `E2E_BACKEND_DIR`), with the state you want to test.

```bash
npm run test:game:watch   # the same game, slower, in a window
```

opens one window with the four screens, live, and the steps of the test. Closing
it does not stop the test.

The test builds the backend and starts it with databases of its own, on ports 4100
and 4125, and removes them at the end. The containers and the data of your local
backend are not touched. An interrupted run is cleaned up by the next one. The
image `alias-api:e2e` stays, so that the next run starts faster.

## Structure

```
src/
├─ app/        router, layout, not found and error pages
├─ features/   one folder per part of the product: landing, rules, auth, home, lobby, chat, game,
│              profile, privacy
├─ shared/     used by several features: UI, forms, API client, session, socket
├─ i18n/       languages and their texts
└─ assets/     the wall font
```

The colours, fonts and breakpoints are theme variables in `src/index.css`.
Sizes are in `rem`, and the root font size grows with the screen up to 8K.

## Session

`src/shared/session/session.ts` keeps the access token in memory; the refresh
token is an HttpOnly cookie. Send a player's requests with `sendAsPlayer()`: it
renews the token when it has expired. Never call `/auth/refresh` elsewhere: the
backend takes two refreshes with one cookie for a theft and ends the session.

## Socket

`src/shared/socket/game-socket.ts` holds the one connection of the app, open
while a player is signed in. It comes back by itself after a break, and replaces
an expired access token. Listen with `onServerEvent()` and send with
`sendEvent()`, which throws refusals as the REST client does and never sends
during a break. The backend describes the events in `docs/socket-events.md`.
Tests play the server with `src/test/fake-socket.ts`.

The error codes of the API are the keys of `errors` in the locales.

## Add an interface language

Write `src/i18n/locales/<code>.ts` with the type `Translation` and list it in
`src/i18n/languages.ts`. A missing text is a type error. Check that the wall
font has the letters of the language, and that the backend takes the code as
`uiLocale`: a player's language is kept in their account, a guest's in the
browser.

## Wall font

`src/assets/fonts/alias-wall.woff2` is Drybrush by GGBotNet (CC0) with added
Russian and Ukrainian letters and the underscore. It has capital letters only.

## Common problems

- **"No connection to the server"** on every page: the backend is not running, or
  it is not at `BACKEND_URL` (http://localhost:3000 by default).
- **`Port 5173 is already in use`**: another dev server is running. Stop it, or set
  `WEB_PORT` and put the new address into `FRONTEND_URL` and `CORS_ORIGINS` of the
  backend.
- **The pages work, but a room does not connect**: the backend refuses the socket
  of an address that is not in its `CORS_ORIGINS`.
- **A phone in the local network is signed out after a reload**: the session cookie
  is `Secure`, and a browser keeps it only over HTTPS or on `localhost`. With
  `WEB_HOST=0.0.0.0` a phone is good for looking at the pages; to play on it, use
  a server with HTTPS.
- **The end-to-end tests do not find a browser**: they use the installed Google
  Chrome.
- **`npm run test:game` does not start**: the message of Docker is in the output.
  Check that Docker runs, that `E2E_BACKEND_DIR` is right and that ports 4100, 4125
  and 4173 are free.
- **The browser console shows `504 (Outdated Optimize Dep)`** after an update of the packages or a
  second dev server in the same folder: restart `npm run dev` and reload the page.
