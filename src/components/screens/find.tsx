import { Button, Field, Notice, Panel, Screen, TurnstileWidget } from '@/components/ui';

/**
 * Email return path (docs/plans/otp-return-path.md). Public entry screen:
 * it renders the caller's own typed identifier and fixed copy. It never
 * receives a circle, an address on record, or a code.
 */
export function FindCirclesScreen({ basePath, notice }: {
  basePath: string;
  notice?: string;
}) {
  return (
    <Screen
      privacyHref={`${basePath}/privacy`}
      title="Open my circles"
      eyebrow="Piñata"
      lede="Enter the email or phone you used when you made your circle, and we’ll send you a code."
    >
      <div className="pn-measure-sm pn-stack pn-stack-lg">
        {notice !== undefined && <Notice kind="error">{notice}</Notice>}
        <Panel as="section" className="pn-stack">
          <form action={`${basePath}/app/find`} method="post" className="pn-stack">
            <Field label="Email or phone number" name="identifier" id="find-identifier" type="text"
              required autoComplete="username" placeholder="you@example.test" />
            <p className="pn-hint pn-small pn-muted">We send a code if this email or number is on one of your circles. Friends don’t need this: they use the link you share.</p>
            <TurnstileWidget />
            <div className="pn-actions">
              <Button type="submit" variant="primary" block>Send my code</Button>
            </div>
          </form>
        </Panel>
      </div>
    </Screen>
  );
}

export function VerifyCodeScreen({ basePath, identifier, notice }: {
  basePath: string;
  identifier: string;
  notice?: string;
}) {
  const waiting = notice !== undefined && /code is on its way/i.test(notice);
  return (
    <Screen
      privacyHref={`${basePath}/privacy`}
      title="Enter the code"
      eyebrow="Piñata"
      lede={identifier
        ? <>If <strong>{identifier}</strong> is on one of your circles, we sent it a six-digit code. It works for ten minutes.</>
        : 'If that email or number is on one of your circles, we sent it a six-digit code. It works for ten minutes.'}
    >
      <div className="pn-measure-sm pn-stack pn-stack-lg">
        {!waiting && notice !== undefined ? <Notice kind="error">{notice}</Notice> : null}
        <Panel as="section" className="pn-stack">
          <form action={`${basePath}/app/verify`} method="post" className="pn-stack">
            <input type="hidden" name="identifier" value={identifier} />
            <Field label="Code" name="code" id="verify-code" type="text" required
              autoComplete="one-time-code" inputMode="numeric" maxLength={6} placeholder="6 digits" />
            <TurnstileWidget />
            <div className="pn-actions">
              <Button type="submit" variant="primary" block>Open my circles</Button>
            </div>
          </form>
        </Panel>
        <Panel as="section" className="pn-stack pn-stack-sm">
          <h2>No code?</h2>
          <p className="pn-small pn-muted">Check your spam folder, or ask for a new code. Each code works for ten minutes.</p>
          <form action={`${basePath}/app/find`} method="post" className="pn-actions">
            <input type="hidden" name="identifier" value={identifier} />
            <TurnstileWidget />
            <Button type="submit" variant="secondary">Send a new code</Button>
          </form>
          <p className="pn-small"><a className="pn-link" href={`${basePath}/app/find`}>Use a different email or number</a></p>
        </Panel>
      </div>
    </Screen>
  );
}
