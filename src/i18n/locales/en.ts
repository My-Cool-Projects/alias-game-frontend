/** The source of the keys: the other languages must have the same ones, or the types fail. */
export const en = {
  brand: 'Alias',
  brandHome: 'Alias, home page',
  language: 'Interface language',
  login: 'Log in',
  createAccount: 'Create account',
  toHome: 'Home page',
  landing: {
    title: 'Alias Online: a word game for two teams',
    headline: 'Don’t say it',
    lead: 'A team word game. One player explains a word in the chat, the others guess it before time runs out.',
    rules: 'Game rules',
    example: {
      label: 'An example of a round',
      caption: 'Only the explainer sees the word',
      word: 'Sunflower',
      firstHint: 'Yellow, grows in a field',
      wrongAnswer: 'wheat',
      secondHint: 'Tall, always turns to the light',
      rightAnswer: 'sunflower',
    },
    how: {
      title: 'How to play',
      teams: {
        title: 'Gather two teams',
        text: 'Each has 2 to 6 players. Create a room and send its code to your friends.',
      },
      explain: {
        title: 'Take turns explaining',
        text: 'Write hints in the chat. The word itself, words with the same root and translations are off limits.',
      },
      score: {
        title: 'Score points',
        text: 'A guessed word is +1, a skipped one is −1. Games are usually played to 30 points.',
      },
    },
    allRules: 'Read all the rules',
  },
  rules: {
    title: 'Rules: Alias Online',
    headline: 'Rules',
    lead: 'One player sees a word and describes it in the chat. Their team writes answers. When time is up, the turn goes to the other team.',
    teams: {
      title: 'Teams and the room',
      items: [
        'There are two teams of 2 to 6 players. Their sizes may differ.',
        'The host picks the language of the words, the topic, the round time (30, 60 or 90 seconds) and the points needed to win.',
        'The settings do not change once the game has started.',
      ],
    },
    turn: {
      title: 'A turn',
      items: [
        'Chance decides which team goes first. After that the teams take turns.',
        'The explainer is random too. Nobody explains twice until everyone in the team has explained.',
        'The round begins when the explainer presses “Start”.',
        'The other team reads the chat meanwhile but cannot write.',
        'You can skip 3 words per round. Skipped and unguessed words go back to the deck.',
      ],
    },
    offline: {
      title: 'If someone drops out',
      items: [
        'We wait 20 seconds for the explainer, then the turn moves on. The points stay.',
        'If a team has fewer than two players online, the game pauses for 3 minutes. If they do not come back, it ends without a winner.',
      ],
    },
    score: {
      title: 'Points',
      guessed: 'a word is guessed',
      series: 'five words in a row without a skip, once per round',
      skipped: 'a word is skipped',
      note: 'The score never drops below zero.',
    },
    forbidden: {
      title: 'The explainer must not',
      items: [
        'say the word itself, its forms or words with the same root: for “run” these are “running” and “runner”;',
        'say the translation of the word;',
        'name its letters, write “starts with…” or “rhymes with…”.',
      ],
    },
    answers: {
      title: 'Which answers count',
      items: [
        'The whole word without typos. Capital and small letters are the same.',
        'The Russian “е” and “ё” are different letters: “еж” does not count for “ёж”.',
        'An answer has up to 5 words. The first correct answer counts.',
        'An answer sent after time is up does not count.',
      ],
    },
    win: {
      title: 'Winning',
      items: [
        'Reach the points set for the room, usually 30. The circle is always played to the end, so both teams get the same number of turns.',
        'If the score is equal, one more circle is played.',
        'If the words run out, the game ends at once by score. An equal score is a draw.',
      ],
    },
  },
  /** By the code of the API: see src/shared/forms/use-error-text.ts. */
  errors: {
    INVALID_VALUE: 'Check this field',
    MUST_NOT_BE_EMPTY: 'Fill in this field',
    INVALID_EMAIL: 'This does not look like an email',
    MAX_STRING_LENGTH_255: 'No more than 255 characters',
    MIN_STRING_LENGTH_3: 'At least 3 characters',
    MAX_STRING_LENGTH_20: 'No more than 20 characters',
    INVALID_NICKNAME_CHARACTERS: 'Only English letters, digits, _ and -',
    MIN_STRING_LENGTH_8: 'At least 8 characters',
    MAX_STRING_LENGTH_128: 'No more than 128 characters',
    PASSWORDS_DO_NOT_MATCH: 'The passwords do not match',
    DATA_CONSENT_REQUIRED: 'We cannot create an account without your consent',
    EMAIL_TAKEN: 'There is already an account with this email',
    NICKNAME_TAKEN: 'This nickname is taken',
    ACCOUNT_NOT_FOUND: 'There is no account with this email',
    ALREADY_ACTIVATED: 'The account is already activated: log in with your password',
    INVALID_CREDENTIALS: 'Wrong email or password',
    ACCOUNT_NOT_ACTIVATED: 'The account is not activated yet. Open the link in our email.',
    ACCOUNT_BLOCKED: 'The account is blocked',
    TOO_MANY_REQUESTS: 'Too many attempts. Try again in {{minutes}} min.',
    NETWORK_ERROR: 'No connection to the server. Check the internet and try again.',
    SERVER_ERROR: 'The server did not manage to answer. Try again a little later.',
  },
  notFound: {
    title: 'Not found: Alias Online',
    headline: 'Blank wall',
    text: 'There is no such page or room. The room may have closed, or the code has a typo.',
  },
  error: {
    title: 'Error: Alias Online',
    headline: 'Paint spill',
    text: 'The page broke because of an error on our side. Try reloading it.',
    reload: 'Reload',
  },
};

export type Translation = typeof en;
