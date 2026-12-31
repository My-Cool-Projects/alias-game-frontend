import { execFile } from 'node:child_process';
import path from 'node:path';

import { loadEnv } from 'vite';

import { WORDS } from './words.ts';

/**
 * The real backend in Docker, as on the dev server: built from the folder of its repository, with
 * its own databases. The Compose project has a name of its own, so the containers for local work
 * are not touched.
 */

const env = loadEnv('test', process.cwd(), 'E2E_');
const FOLDER = path.resolve(env['E2E_BACKEND_DIR'] || '../alias-game-backend');
const HERE = import.meta.dirname;

export const SITE_PORT = Number(env['E2E_PORT'] || 4173);
export const SITE_URL = `http://localhost:${SITE_PORT}`;
/** As in backend.env. */
export const API_URL = 'http://localhost:4100';
const MAIL_URL = 'http://localhost:4125/api/v1';

const ADMIN = { email: 'admin@example.com', password: 'correct horse admin' };

const docker = (args: string[], input = '') =>
  new Promise<string>((resolve, reject) => {
    const child = execFile(
      'docker',
      args,
      { env: { ...process.env, FRONTEND_URL: SITE_URL } },
      (error, stdout, stderr) =>
        error ? reject(new Error(`docker ${args.join(' ')}\n${stderr}`)) : resolve(stdout),
    );
    child.stdin?.end(input);
  });

const compose = (args: string[], input?: string) =>
  docker(
    [
      ...['compose', '-p', 'alias-e2e', '--env-file', path.join(HERE, 'backend.env')],
      ...['-f', path.join(FOLDER, 'docker/dev/docker-compose.yml')],
      ...['-f', path.join(HERE, 'docker-compose.yml')],
      ...args,
    ],
    input,
  );

async function send<T>(url: string, body?: object, token?: string): Promise<T> {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${url}: ${response.status} ${await response.text()}`);
  return (await response.json()) as T;
}

/** A theme with words, added by an administrator as on a new server. */
async function fillDictionary() {
  await compose(
    ['exec', '-T', 'api1', 'node', 'dist/cli/create-admin.js']
      .concat(['--email', ADMIN.email])
      .concat(['--nickname', 'Admin']),
    `${ADMIN.password}\n${ADMIN.password}\n`,
  );
  const api = `${API_URL}/api/v1`;
  const { accessToken } = await send<{ accessToken: string }>(`${api}/auth/login`, ADMIN);
  const titles = { en: 'Around us', ru: 'Вокруг нас', uk: 'Навколо нас' };
  const theme = await send<{ id: number }>(
    `${api}/admin/themes`,
    { code: 'around', titles },
    accessToken,
  );
  await send(
    `${api}/admin/words`,
    { themeId: theme.id, language: 'en', texts: Object.keys(WORDS) },
    accessToken,
  );
}

export async function startBackend() {
  await docker(['build', '-t', 'alias-api:e2e', FOLDER]);
  // What an interrupted run left.
  await removeBackend();
  await compose(['up', '-d', '--wait']);
  await fillDictionary();
}

/** With its databases. */
export const removeBackend = () => compose(['down', '-v']);

/** As a crash does: nothing is finished or saved. */
export const killServer = () => compose(['kill', 'api1']);

export const startServer = () => compose(['start', 'api1']);

/** The link in the email that a player got. */
export async function linkFromEmail(address: string): Promise<string> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const { messages } = await send<{ messages: { ID: string }[] }>(
      `${MAIL_URL}/search?query=${encodeURIComponent(`to:${address}`)}`,
    );
    if (messages[0]) {
      const { Text } = await send<{ Text: string }>(`${MAIL_URL}/message/${messages[0].ID}`);
      const link = Text.match(/https?:\/\/\S+token=[\w-]+/)?.[0];
      if (link) return link;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`No email with a link came to ${address}`);
}
