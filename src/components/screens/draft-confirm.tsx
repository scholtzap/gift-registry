import { AmountField, Badge, Button, Cta, Field, IdemKey, Notice, Panel, Screen, type CircleContext, type NavItem } from '@/components/ui';
import { CURRENCIES, DEFAULT_CURRENCY, currencyLabel, isCurrency, minorToInput } from '@/lib/money';

export type DraftScreenData = {
  id?: string;
  title: string;
  retailer: string | null;
  priceMinor: number | null;
  /** What the person typed, echoed back unchanged after a rejected submit. */
  priceAmount?: string;
  currency: string;
  source?: string;
};

// Adder-scoped draft only. The route supplies the authenticated role and private, no-store headers.
// Both projections land here: `role` selects the copy and the hidden visibility value.
export type RegistrySuggestion = {
  id: string;
  title: string;
  price: string | null;
};

export function DraftConfirmScreen({ draft, basePath, role, notice, circle, defaultCurrency, suggestions = [] }: {
  draft: DraftScreenData | null;
  basePath: string;
  role: 'owner' | 'friend';
  notice?: string;
  circle?: CircleContext;
  defaultCurrency?: string;
  /** Owner-only: registry wishes not yet linked to this circle. */
  suggestions?: RegistrySuggestion[];
}) {
  const currency = draft?.currency ?? defaultCurrency ?? DEFAULT_CURRENCY;
  const supportsCurrency = isCurrency(currency);
  const isOwner = role === 'owner';
  const priceDefault = !supportsCurrency ? ''
    : draft?.priceAmount ?? (typeof draft?.priceMinor === 'number' ? minorToInput(draft.priceMinor) : '');
  const nav: NavItem[] = [
    { href: basePath, label: isOwner ? 'Wishes' : 'Gifts', icon: 'ledger' },
    { href: `${basePath}/draft`, label: isOwner ? 'Add' : 'Suggest', icon: 'add', current: true },
    { href: `${basePath}/settings`, label: 'Settings', icon: 'settings' },
  ];

  return (
    <Screen
      title={draft ? 'Review your draft' : isOwner ? 'Add a wish' : 'Suggest a secret gift'}
      lede={draft
        ? 'Check the title, retailer and price, and correct anything that is wrong.'
        : isOwner
          ? 'Something you would love. Friends see it on your list.'
          : 'A gift idea for the group to plan around.'}
      backHref={basePath}
      backLabel={isOwner ? 'Back to your wishes' : 'Back to the gift list'}
      circle={circle}
      nav={nav}
    >
      {/* One form with one primary action, so the reading measure holds the width instead of
          `.pn-cols`: splitting three fields across columns would only scatter the confirm path. */}
      <div className="pn-stack pn-measure">
        {notice && <Notice kind="success">{notice}</Notice>}

        {isOwner && suggestions.length > 0 && (
          <Panel as="section" className="pn-stack" aria-labelledby="registry-suggestions-title">
            <h2 id="registry-suggestions-title">From your registry</h2>
            <p className="pn-muted">Wishes you saved that are not linked to this circle yet. New links stay hidden until you show them from Sharing.</p>
            <ul className="pn-list">
              {suggestions.map((item) => (
                <li key={item.id} className="pn-between">
                  <div>
                    <p><strong>{item.title}</strong></p>
                    {item.price && <p className="pn-small pn-muted">{item.price}</p>}
                  </div>
                  <form method="post" action={`${basePath}/draft`}>
                    <input type="hidden" name="intent" value="link_registry" />
                    <input type="hidden" name="registryItemId" value={item.id} />
                    <Button type="submit" variant="secondary">Add, hidden</Button>
                  </form>
                </li>
              ))}
            </ul>
            <div className="pn-actions">
              <Cta href={`${basePath}/registry`}>Open Sharing</Cta>
            </div>
          </Panel>
        )}

        {/* A foreign-currency draft is a refusal, not a conversion: error severity, never a note. */}
        {!supportsCurrency && (
          <Notice kind="error">
            <p>This draft uses {currency}, which Piñata does not support. Confirmation is unavailable.
              Return to the circle and start a manual entry in a supported currency; no conversion
              has been made.</p>
          </Notice>
        )}

        {(draft || role === 'friend') && (
          <div className="pn-row">
            {draft && <Badge tone="open">Unconfirmed draft</Badge>}
            {role === 'friend' && <Badge tone="human">Friends only</Badge>}
          </div>
        )}

        {(draft || role === 'friend') && (
          <p className="pn-note">
            {draft && <>Nothing is added until you confirm.</>}
            {role === 'friend' && <>{draft ? ' ' : ''}The recipient won&apos;t see this item; it is added for friends only.</>}
          </p>
        )}

        <form action={`${basePath}/draft`} method="post" encType="multipart/form-data" className="pn-stack">
          <input type="hidden" name="intent" value="confirm" />
          <IdemKey />
          {!supportsCurrency && <input type="hidden" name="currency" value={currency} />}
          <input type="hidden" name="visibility" value={role === 'friend' ? 'friend_only' : 'owner_visible'} />
          {draft?.id && <input type="hidden" name="ingestEventId" value={draft.id} />}

          <Panel className="pn-stack">
            <h2>Item details</h2>
            <Field
              label="Title"
              name="title"
              id="draft-title"
              defaultValue={draft?.title ?? ''}
              required
              maxLength={200}
              hint="Up to 200 characters. Include the size or colour if it matters."
            />
            <Field
              label="Retailer (optional)"
              name="retailer"
              id="draft-retailer"
              defaultValue={draft?.retailer ?? ''}
              maxLength={200}
              hint="Leave blank if you do not know where to buy it."
            />
          </Panel>

          {/* The only toned surface on the screen: this panel is about money, so it takes the green. */}
          <Panel className="pn-stack" tone="money">
            <h2>Price</h2>
            {supportsCurrency && (
              <div className="pn-field">
                <label htmlFor="draft-currency">Currency</label>
                <select className="pn-input" id="draft-currency" name="currency" defaultValue={currency} aria-describedby="draft-currency-hint">
                  {CURRENCIES.map((code) => <option key={code} value={code}>{currencyLabel(code)}</option>)}
                </select>
                <p className="pn-hint pn-small pn-muted" id="draft-currency-hint">{role === 'friend'
                  ? 'Any pool on this gift uses the same currency.'
                  : 'Friends see the price in this currency.'}</p>
              </div>
            )}
            <AmountField
              label="Price"
              name="priceAmount"
              id="draft-price"
              currency={currency}
              defaultValue={priceDefault}
              hint="Like 1899 or 249.50. Leave blank if the price is unknown."
            />
            <p className="pn-small pn-muted">Check the price yourself before confirming.</p>
          </Panel>

          <Panel className="pn-stack">
            <h2>Photo (optional)</h2>
            <div className="pn-field">
              <label htmlFor="draft-photo">Product photo</label>
              <input className="pn-input" id="draft-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="draft-photo-privacy" />
            </div>
            {/* The privacy notice sits next to the upload it is about, not only in the footer. */}
            <div className="pn-note pn-small" id="draft-photo-privacy">
              <p>
                JPEG, PNG or WebP, up to 5 MB. We save a resized copy with the location and camera
                details removed. {role === 'friend'
                  ? 'Only friends in this circle can see it; the person getting the gift never does.'
                  : 'You and the friends in this circle can see it.'} Please use a photo of the
                product, not of people.
              </p>
              <p><a className="pn-link pn-link-target" href="/privacy">Privacy notice</a></p>
            </div>
          </Panel>

          <div className="pn-actions">
            <Button type="submit" disabled={!supportsCurrency}>{draft ? 'Confirm and add item' : isOwner ? 'Add to my list' : 'Add for the group'}</Button>
          </div>
        </form>

        {/* Intake explains how a draft arrives; it is context, not a step, so it stays tight and
            muted below the form rather than competing with it. */}
        <Panel as="aside" className="pn-stack pn-panel-tight">
          <details className="pn-stack pn-stack-sm">
          <summary>Add by WhatsApp instead</summary>
          <p>
            When WhatsApp intake is configured and this circle is registered, send a voice note,
            product screenshot or retailer link to the Piñata business number. Intake creates a
            draft to review here, not a confirmed item.
          </p>
          <p className="pn-small pn-muted">
            This screen does not connect to WhatsApp or send messages. If you have not been given
            the business number, use manual entry instead.
          </p>
          </details>
        </Panel>
      </div>
    </Screen>
  );
}
