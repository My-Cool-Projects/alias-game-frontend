# alias-game-frontend

Real-time browser word-guessing game Alias for two teams.

Created from the official Vite template that the React documentation recommends
(`npm create vite@latest -- --template react-ts`).

## Run

Node.js 24 (see `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:5173, where the links in the backend's emails lead
```

The dev and preview servers pass `/api` and `/socket.io` on to the backend at
`http://localhost:3000`. In production a proxy must do the same, as the app
calls its own origin. The emails of a local backend are in Mailpit,
http://localhost:8025.

To change the address of the backend or the ports, copy `.env.example` to
`.env`.

How to put a version on a server: [docker/README.md](docker/README.md).

## Checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm test           # unit and component tests
npm run test:e2e   # builds the app and opens it in the installed Google Chrome
npm run build
```

## Structure

```
src/
├─ app/        router, layout, not found and error pages
├─ features/   one folder per part of the product: landing, rules, auth, home, lobby, chat, game,
│              profile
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
