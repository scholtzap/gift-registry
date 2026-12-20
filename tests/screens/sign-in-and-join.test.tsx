import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { VerifyCodeScreen } from '@/components/screens/find';
import { JoinScreen } from '@/components/screens/join';
import { HubScreen } from '@/components/screens/hub';

it('PUBLIC: the code page names what was typed once, and offers a new code or another address', () => {
  const html = renderToStaticMarkup(createElement(VerifyCodeScreen, {
    basePath: '', identifier: 'someone@example.test', notice: 'If that email or phone is on a circle, a code is on its way. It expires in ten minutes.',
  }));
  expect(html).toContain('<strong>someone@example.test</strong>');
  // One instruction, not the same sentence three times.
  expect(html.match(/six-digit code|six digits/g)).toHaveLength(1);
  expect(html).toMatch(/<form\b[^>]*action="\/app\/verify"/);
  // One form only, so a configured bot check is never loaded twice on this page.
  expect(html.match(/<form\b/g)).toHaveLength(1);
  expect(html).toMatch(/<a\b[^>]*href="\/app\/find"[^>]*>Send a new code, or use a different email or number<\/a>/);
});

it('PUBLIC: asking to join says the request is noted, without the refusal wording', () => {
  const html = renderToStaticMarkup(createElement(JoinScreen, { asked: true, initialName: 'Test Friend', initialPhone: '+999000' }));
  expect(html).toContain('Your request is noted');
  expect(html).toContain('come back to this link and tap Continue');
  expect(html).not.toContain('We could not let you in');
  expect(html).not.toContain('What to check');
});

it('PUBLIC: a signed-in person starting another circle gets their details filled in and no sign-in door', () => {
  const html = renderToStaticMarkup(createElement(HubScreen, { signedIn: true, initial: { name: 'Test Owner', email: 'owner@example.test' } }));
  expect(html).toMatch(/<h1\b[^>]*>Start another circle<\/h1>/);
  expect(html).toContain('value="Test Owner"');
  expect(html).toContain('value="owner@example.test"');
  expect(html).not.toContain('Open with a code');
  const signedOut = renderToStaticMarkup(createElement(HubScreen, {}));
  expect(signedOut).toContain('Open with a code');
  expect(signedOut).toContain('I already have a circle');
});
