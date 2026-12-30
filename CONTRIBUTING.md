# Contributing

## Branches

- `dev` is where the work comes together.
- `main` is production.

Both change only through a Pull Request; a direct push is refused by a Git hook.
Start your work from the newest `dev` and open the Pull Request to `dev`: it is
squashed into one commit. A release is a Pull Request from `dev` to `main`, merged
with a merge commit.

## Commits

One commit is one logical change, with its tests and documentation. The project
builds and passes its checks after every commit, and each can be reverted alone.

The format is [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```
<type>(<scope>): <subject>

Why the change was needed, and what is worth knowing about it.
```

- Types: `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`,
  `revert`.
- Scopes: `web`, `auth`, `lobby`, `game`, `profile`, `admin`, `i18n`, `ui`,
  `docker`, `deps`, `ci`, `docs`, `release`.
- The subject is in the imperative mood and lower case, without a full stop. The
  whole first line has 72 characters at most, the other lines 100.
- Everything is in English.

`npm ci` turns on the Git hooks:

- before a commit, the changed files are linted and formatted;
- the message of the commit is checked;
- before a push, the types and the unit tests are checked.

## Before a Pull Request

Run every check of the [README](README.md#checks): the hooks run only a part of
them. In the Pull Request say what changed and why, and how it was tested. For a
visible change add screenshots, of a phone and of a computer.

## Rules of the code

- **API**: the backend is the source of truth: Swagger UI for REST and its
  `docs/socket-events.md` for the socket. Release the backend first when a change
  needs both.
- **Game**: show what the server says. The score, the time, the turns and the
  accepted answers are never decided in the browser.
- **Texts**: no text in the components. Add it to every language in
  `src/i18n/locales`.
- **Screens**: check a change from a phone to a large monitor. Sizes are in `rem`.
- **Environment variables**: everything that begins with `VITE_` can be read by
  everyone in the built app.
- **Secrets**: never commit a `.env`, a password or a key.
