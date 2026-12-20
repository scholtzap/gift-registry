import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LandingScreen } from '@/components/screens/landing';
import LandingPage, { dynamic, revalidate } from '@/app/page';

// Public rendering must work without identity, a database, or request state.
vi.mock('@/server/db/client', () => {
  throw new Error('The public landing must not load the database');
});
vi.mock('@/server/auth/session', () => {
  throw new Error('The public landing must not load actor sessions');
});
vi.mock('next/headers', () => {
  throw new Error('The public landing must not read request state');
});

const renderLanding = () => renderToStaticMarkup(createElement(LandingScreen));
const sourceAt = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Static import specifiers, in order. TypeScript 7 ships no JS compiler API, so read the
// declarations directly; dynamic import() and require() are refused separately below.
function importsOf(source: string) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return [...code.matchAll(/^\s*import\s+(?:type\s+)?(?:[^'";]*?\bfrom\s*)?['"]([^'"]+)['"]/gm)].map((match) => match[1]!);
}

function textOf(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('the public Piñata landing', () => {
  it('pins one primary app CTA and offers no private circle or card links', () => {
    const html = renderLanding();
    const anchors = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    const appLinks = anchors.filter((anchor) => anchor[1] === '/app');
    // Primary "Start" and secondary "My circles" both open the hub; chrome hides My circles on the landing.
    expect(appLinks).toHaveLength(2);
    const primary = appLinks.find((anchor) => anchor[0].includes('pn-button-primary'));
    expect(primary).toBeDefined();
    expect(textOf(primary![2]!)).toBe('Start your circle');
    expect(textOf(html)).toContain('My circles');
    expect(anchors.map((anchor) => anchor[1])).toEqual([
      '#pn-content', '/', '/app', '/app', '/', '/guide', '/privacy', 'https://scholtz.work',
    ]);
    expect(html).toContain('Site built by');
    expect([...html.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map((m) => m[1])).toEqual(['https://scholtz.work']);
    expect(html).not.toMatch(/(?:href|src)="(?:\/c\/|\/cards?\/|\/api\/)/);
  });

  it('does not repeat the site how-it-works telling (CR-UX-06)', () => {
    const html = renderLanding();
    const text = textOf(html);
    expect(text).toContain('Group gifts. Surprise intact.');
    expect(html).not.toContain('id="how-it-works"');
    for (const step of ['Say it. Then confirm it.', 'Friends coordinate.', 'Share the card yourself.']) {
      expect(text).not.toContain(step);
    }
    expect(text).toContain('WhatsApp group');
    expect(text).toContain('The gift recipient sees their wishlist, not who has claimed or pooled.');
  });

  it('carries a plain Demo marker only when demo mode is on (CR-UX-06)', () => {
    expect(textOf(renderLanding())).not.toMatch(/^Demo\b|\bDemo\b/);
    const demoHtml = renderToStaticMarkup(createElement(LandingScreen as import('react').ComponentType<{ demo?: boolean }>, { demo: true }));
    expect(textOf(demoHtml)).toContain('Demo');
  });

  it('labels its small fictional preview instead of presenting live activity', () => {
    const html = renderLanding();
    expect(html).toContain('aria-labelledby="landing-example-title"');
    expect(html).toContain('id="landing-example-title"');
    const text = textOf(html);
    const example = html.match(/<aside\b[^>]*>([\s\S]*?)<\/aside>/);
    expect(example).not.toBeNull();
    expect(textOf(example![1]!)).toBe(
      'Example Illustration Fictional illustration, not a live circle. ' +
      'A wish, in your words A picnic blanket “Something for slow afternoons in the park.” ' +
      'A card, shared by a friend For the next sunny afternoon.',
    );
    expect(html).not.toMatch(/data-(?:circle|user|actor|contributor)|circleId|shareSlug|userId|\+\d{8,}/);
    // The seeded demo circle and cast are the concrete leak this guards: none of their
    // identifiers or names may ever reach the public page.
    expect(html).not.toContain('nadia-30th');
    expect(html).not.toMatch(/Nadia|Thabo|Lerato|Sibusiso|Petersen|Mokoena|Dube|Khumalo/);
    expect(text).not.toMatch(/\b(?:R\s*\d|ZAR|USD|GBP|pledged|funded|remaining|contributors?|testimonials?|certified|GDPR|POPIA)\b/i);
    expect(html).not.toMatch(/<form\b|<input\b|<iframe\b|<video\b/);
  });

  it('renders deterministically with no props or actor context', () => {
    expect(LandingScreen.length).toBe(0);
    expect(renderLanding()).toBe(renderLanding());
    vi.stubEnv('DEMO_MODE', 'off');
    try {
      expect(renderToStaticMarkup(createElement(LandingPage))).toBe(renderLanding());
    } finally {
      vi.unstubAllEnvs();
    }
    expect(dynamic).toBe('force-static');
    expect(revalidate).toBe(300);
  });

  it('keeps the page adapter and screen imports restricted to the public UI', () => {
    const screen = sourceAt('../../src/components/screens/landing.tsx');
    const page = sourceAt('../../src/app/page.tsx');
    expect(importsOf(screen)).toEqual(['@/components/ui']);
    expect(importsOf(page)).toEqual(['@/components/screens/landing']);
    expect(page).toContain('PINATA_BASE_PATH');
    for (const source of [screen]) {
      expect(source).not.toMatch(/\b(?:cookies|headers|fetch|withActor|readSession|prisma|process)\b|import\s*\(|require\s*\(/);
      expect(source).not.toMatch(/['"]use client['"]|\basync\b/);
    }
  });

  it('uses native landmarks, a clear heading sequence, and the supplied mark', () => {
    const html = renderLanding();
    expect(html.match(/<main\b/g)).toHaveLength(1);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).not.toContain('id="how-it-works"');
    expect(html).toMatch(/<img\b[^>]*src="\/icon.png"[^>]*alt=""/);
    // Header brand, footer brand, three demo screenshots.
    expect(html.match(/<img\b/g)).toHaveLength(5);
    for (const shot of ['owner-ledger', 'friend-ledger', 'gift-card']) {
      expect(html).toContain(`src="/screenshots/${shot}.png"`);
    }
    expect(html.match(/<header\b/g)).toHaveLength(1);
    expect(html.match(/<footer\b/g)).toHaveLength(1);
    expect(html).toContain('href="#pn-content"');
    expect(html).toMatch(/<main\b[^>]*id="pn-content"[^>]*tabindex="-1"/);
    expect(html).toContain('pn-hero');
    expect(html).toContain('pn-card-preview');
    expect(html).not.toMatch(/role="button"|tabindex="[1-9]\d*"|<h[4-6]\b/);
  });
});

describe('landing screenshot strip (CR-UX-03)', () => {
  it('shows no development copy and every rendered image resolves to a real PNG', () => {
    const html = renderLanding();
    expect(html).not.toContain('tests/browser');
    expect(html).not.toContain('screenshots.spec');
    const srcs = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/g)].map((m) => m[1]!);
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) {
      const pub = join(process.cwd(), 'public', src);
      const app = join(process.cwd(), 'src/app', src.replace(/^\//, ''));
      const file = existsSync(pub) ? pub : app;
      expect(existsSync(file), `${src} should resolve`).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
      if (src.endsWith('.png')) {
        expect([...readFileSync(file).subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
      }
    }
  });
});
