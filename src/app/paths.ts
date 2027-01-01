export const PATHS = {
  home: '/',
  rules: '/rules',
  privacy: '/privacy',
  createRoom: '/create',
  room: '/room/:code',
  profile: '/profile',
  security: '/profile/security',
  login: '/login',
  register: '/register',
  forgot: '/forgot',
  // The backend puts these three into its emails, with ?token=.
  activate: '/activate',
  reset: '/reset',
  confirmEmail: '/confirm-email',
} as const;

export const roomPath = (code: string) => PATHS.room.replace(':code', code);

/** What the login page can tell the player who was brought there. */
const LOGIN_NOTICES = ['activated', 'password-changed', 'replaced', 'blocked', 'ended'] as const;

export type LoginNotice = (typeof LOGIN_NOTICES)[number];

export const NOTICE_PARAM = 'notice';

export const isLoginNotice = (value: string | null): value is LoginNotice =>
  LOGIN_NOTICES.some((notice) => notice === value);

export const loginPath = (notice: LoginNotice) => `${PATHS.login}?${NOTICE_PARAM}=${notice}`;
