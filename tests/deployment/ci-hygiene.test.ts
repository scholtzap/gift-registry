import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

/**
 * GitHub Actions must stay pinned to commit SHAs and Node 24 runtimes.
 * Mutable tags such as `@v4` were the Node 20 deprecation source on main.
 */
const workflowsDir = '.github/workflows';
const workflows = readdirSync(workflowsDir)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => ({ name, text: readFileSync(join(workflowsDir, name), 'utf8') }));

it('pins every third-party action to a 40-character commit SHA', () => {
  const uses = workflows.flatMap(({ name, text }) =>
    [...text.matchAll(/^\s+(?:- )?uses:\s+(\S+)/gm)].map((match) => ({ name, spec: match[1]! })),
  );
  expect(uses.length).toBeGreaterThan(0);
  for (const { name, spec } of uses) {
    if (spec.startsWith('scholtzap/')) continue;
    expect(spec, `${name} uses ${spec}`).toMatch(/@[0-9a-f]{40}$/);
  }
});

it('does not reference Node 20 action tags', () => {
  for (const { name, text } of workflows) {
    expect(text, name).not.toMatch(/actions\/checkout@v[1-4]\b/);
    expect(text, name).not.toMatch(/actions\/setup-node@v[1-4]\b/);
    expect(text, name).not.toMatch(/actions\/setup-python@v[1-5]\b/);
    expect(text, name).not.toMatch(/pnpm\/action-setup@v[1-4]\b/);
    expect(text, name).not.toMatch(/gitleaks\/gitleaks-action@v2\b/);
  }
});

it('keeps Dependabot version updates for npm and GitHub Actions', () => {
  const dependabot = readFileSync('.github/dependabot.yml', 'utf8');
  expect(dependabot).toContain('package-ecosystem: npm');
  expect(dependabot).toContain('package-ecosystem: github-actions');
});

it('asks setup-python for a version that exists on Ubuntu 26.04', () => {
  const workflow = readFileSync('.github/workflows/plans-registry-gate.yml', 'utf8');
  expect(workflow).toContain('python-version: "3.12"');
  expect(workflow).not.toContain('python-version: "3.9"');
});
