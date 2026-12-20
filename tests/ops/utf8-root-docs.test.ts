import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('keeps git-root markdown readable as UTF-8 so Notion sync cannot crash on a Windows-1252 dash', () => {
  const files = readdirSync('.').filter((name) => name.endsWith('.md'));
  expect(files).toContain('MISTAKES.md');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const name of files) {
    const bytes = readFileSync(name);
    expect(() => decoder.decode(bytes), name).not.toThrow();
  }
});
