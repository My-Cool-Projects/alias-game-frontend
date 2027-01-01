# Changelog

The versions follow [Semantic Versioning](https://semver.org). Before 1.0.0, the
first release for real players, a new minor version may change anything.

## 0.1.0

The first version of the site. It needs the backend of the same version, 0.1.0.

### Added

- Accounts: registration with an activation email, login, a forgotten password,
  changing the password and the email.
- Rooms: creating one, joining by a code or a link, two teams, the rights of the
  host.
- The game: the word on the wall, hints and answers in the chat, skips, the score,
  the results of a round and of the game, pauses when players drop out.
- The game goes on after a reload, a lost connection and a restart of the server.
- The profile with the statistics of the player.
- The interface in English, Russian and Ukrainian, from phones to 8K monitors.
- The privacy policy in the three languages.
- An image and Compose files for the dev and prod servers.

### Accessibility

- An automatic check by the rules of WCAG 2.2 AA (axe) finds no errors.
- Lists that scroll can be reached from the keyboard.
- The contrast of the texts is at least 4.5 : 1, of large ones 3 : 1.

### Known limits

- The site needs HTTPS: without it a browser does not keep the login.
