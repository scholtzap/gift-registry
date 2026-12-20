import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('sets nosniff, same-origin referrer, frame denial and a tight permissions policy', () => {
  const config = readFileSync('next.config.mjs', 'utf8');
  expect(config).toContain("key: 'X-Content-Type-Options', value: 'nosniff'");
  expect(config).toContain("key: 'Referrer-Policy', value: 'same-origin'");
  expect(config).toContain("key: 'X-Frame-Options', value: 'DENY'");
  expect(config).toContain('camera=(), microphone=(), geolocation=(), payment=()');
  expect(config).toContain('poweredByHeader: false');
});
