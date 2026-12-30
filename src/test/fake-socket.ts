import { vi } from 'vitest';

type Listener = (...args: unknown[]) => void;
type Handshake = { token: string | null; protocolVersion: number; clientVersion: string };

/** Stands in for the socket of socket.io-client. A test plays the server. */
export class FakeSocket {
  connected = false;
  /** Socket.IO's own: connected, or trying to connect by itself. */
  active = false;
  /** What the client sent in each handshake. */
  readonly handshakes: Handshake[] = [];
  readonly sent: { event: string; payload: unknown }[] = [];
  /** The acknowledgement of the server; an error stands for none in time. */
  answer: (event: string, payload: unknown) => unknown = () => ({ ok: true });

  private readonly listeners = new Map<string, Set<Listener>>();
  private auth: (send: (data: Handshake) => void) => void = () => {};

  init(options: { auth: (send: (data: Handshake) => void) => void }): this {
    this.auth = options.auth;
    return this;
  }

  on(event: string, listener: Listener) {
    this.listeners.set(event, (this.listeners.get(event) ?? new Set()).add(listener));
  }

  off(event: string, listener: Listener) {
    this.listeners.get(event)?.delete(listener);
  }

  connect = vi.fn(() => {
    this.active = true;
    this.auth((data) => this.handshakes.push(data));
  });

  disconnect = vi.fn(() => {
    const wasConnected = this.connected;
    this.connected = this.active = false;
    if (wasConnected) this.receive('disconnect', 'io client disconnect');
  });

  timeout() {
    return this;
  }

  async emitWithAck(event: string, payload?: unknown): Promise<unknown> {
    this.sent.push({ event, payload });
    const answer = this.answer(event, payload);
    if (answer instanceof Error) throw answer;
    return answer;
  }

  /** An event of the server, or of the socket itself. */
  receive(event: string, ...args: unknown[]) {
    this.listeners.get(event)?.forEach((listener) => listener(...args));
  }

  accept() {
    this.connected = this.active = true;
    this.receive('connect');
  }

  /** The handshake is refused: Socket.IO gives up. */
  refuse(code: string) {
    this.active = false;
    this.receive('connect_error', Object.assign(new Error(code), { data: { code } }));
  }

  /** The connection breaks: Socket.IO goes on trying, unless the server closed it on purpose. */
  break(reason = 'transport close') {
    this.connected = false;
    this.active = reason !== 'io server disconnect';
    this.receive('disconnect', reason);
  }

  reset() {
    this.connected = this.active = false;
    this.handshakes.length = this.sent.length = 0;
    this.answer = () => ({ ok: true });
    this.connect.mockClear();
    this.disconnect.mockClear();
  }
}

export const fakeSocket = new FakeSocket();
