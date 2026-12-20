import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/**
 * The automatic deploy runs only for changes a visitor could notice (Arno, 2026-12-20: spend
 * Actions minutes on material changes only), only from main, only once switched on, and only
 * against a pinned host key.
 */
const workflow = readFileSync('.github/workflows/deploy-oracle.yml', 'utf8');
const paths = [...workflow.matchAll(/^\s+- "([^"]+)"$/gm)].map((match) => match[1]!);

it('deploys only for files the running app is built from', () => {
  expect(paths).toEqual(expect.arrayContaining(['src/**', 'public/**', 'prisma/**', 'pnpm-lock.yaml']));
  for (const path of paths) {
    expect(path).not.toMatch(/^(tests|docs\/plans|\.github)\b/);
    expect(path).not.toMatch(/\.md$/);
  }
});

it('stays off until switched on, deploys main only, and never skips the host key check', () => {
  expect(workflow).toContain("vars.ENABLE_PINATA_VM_DEPLOY == 'true'");
  expect(workflow).toContain("github.ref == 'refs/heads/main'");
  expect(workflow).toContain('StrictHostKeyChecking=yes');
  expect(workflow).not.toMatch(/StrictHostKeyChecking=no|accept-new/);
  expect(workflow).toContain('cancel-in-progress: false');
});
