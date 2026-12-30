import { afterEach, describe, expect, it, vi } from 'vitest';

import { readLanguage, saveLanguage } from './language-storage.ts';

describe('language storage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is English until a language is chosen', () => {
    expect(readLanguage()).toBe('en');
  });

  it('remembers the choice', () => {
    saveLanguage('uk');
    expect(readLanguage()).toBe('uk');
  });

  it('ignores a language that does not exist', () => {
    saveLanguage('xx');
    expect(readLanguage()).toBe('en');
  });

  it('works when the browser forbids storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(() => saveLanguage('ru')).not.toThrow();
    expect(readLanguage()).toBe('en');
  });
});
