# alias-game-frontend

Real-time browser word-guessing game Alias for two teams.

Created from the official Vite template that the React documentation recommends
(`npm create vite@latest -- --template react-ts`).

## Run

Node.js 24 (see `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:5173, the origin the backend allows by default
```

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
├─ features/   one folder per part of the product: landing, rules
├─ shared/     UI components and hooks used by several features
├─ i18n/       languages and their texts
└─ assets/     the wall font
```

The colours, fonts and breakpoints are theme variables in `src/index.css`.
Sizes are in `rem`, and the root font size grows with the screen up to 8K.

## Add an interface language

Write `src/i18n/locales/<code>.ts` with the type `Translation` and list it in
`src/i18n/languages.ts`. A missing text is a type error. Check that the wall
font has the letters of the language.

## Wall font

`src/assets/fonts/alias-wall.woff2` is Drybrush by GGBotNet (CC0) with added
Russian and Ukrainian letters and the underscore. It has capital letters only.
