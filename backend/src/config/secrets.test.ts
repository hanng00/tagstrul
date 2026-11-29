import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { getTrafikverketApiKey, resetSecretsCache } from './secrets.ts';

describe('getTrafikverketApiKey', () => {
  const original = process.env.TRAFIKVERKET_API_KEY_PARAMETER;

  beforeEach(() => {
    resetSecretsCache();
    process.env.TRAFIKVERKET_API_KEY_PARAMETER = '/tagstrul/trafikverket-api-key';
  });

  afterEach(() => {
    if (original === undefined) delete process.env.TRAFIKVERKET_API_KEY_PARAMETER;
    else process.env.TRAFIKVERKET_API_KEY_PARAMETER = original;
  });

  it('is undefined without a configured parameter, and does not call SSM', async () => {
    delete process.env.TRAFIKVERKET_API_KEY_PARAMETER;
    let calls = 0;
    expect(await getTrafikverketApiKey(async () => (calls++, 'key'))).toBeUndefined();
    expect(calls).toBe(0);
  });

  it('reads the configured parameter once and caches it', async () => {
    const names: string[] = [];
    const read = async (name: string) => (names.push(name), ' secret-key\n');
    expect(await getTrafikverketApiKey(read)).toBe('secret-key');
    expect(await getTrafikverketApiKey(read)).toBe('secret-key');
    expect(names).toEqual(['/tagstrul/trafikverket-api-key']);
  });

  it('falls back to undefined when SSM fails, and retries on the next call', async () => {
    let calls = 0;
    const read = async () => {
      calls++;
      if (calls === 1) throw new Error('AccessDenied');
      return 'key';
    };
    expect(await getTrafikverketApiKey(read)).toBeUndefined();
    expect(await getTrafikverketApiKey(read)).toBe('key');
    expect(calls).toBe(2);
  });

  it('treats an empty parameter as no key', async () => {
    expect(await getTrafikverketApiKey(async () => '  ')).toBeUndefined();
  });
});
