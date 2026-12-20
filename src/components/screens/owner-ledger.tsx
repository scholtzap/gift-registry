import type { ReactNode } from 'react';
import { AmountField, AttributeList, Badge, Button, Cta, DateLine, EmptyState, EventDateForm, Field, ItemPhoto, Notice, PhotoUploadForm, Panel, Screen, type CircleContext, type NavItem } from '@/components/ui';
import type { OwnerCircleView, OwnerItemView } from '@/server/views';

const ATTRIBUTE_OPTIONS: [string, string][] = [
  ['shoe_size', 'Shoe size'],
  ['top', 'Top size'],
  ['bottom', 'Bottom size'],
  ['ring_size', 'Ring size'],
  ['colour', 'Colour'],
  ['other', 'Something else'],
];

// Owner projection only; this screen never fetches data or reads coordination state.
export function OwnerLedgerScreen({ view, basePath, notice, eventDateDraft, menu, shareUrl, attributeNotice }: {
  view: OwnerCircleView;
  basePath: string;
  notice?: string;
  attributeNotice?: string;
  eventDateDraft?: string | null;
  menu?: ReactNode;
  /** The absolute `/c/<slug>` URL the owner pastes into their group. */
  shareUrl: string;
}) {
  const draftHref = `${basePath}/draft`;
  const settingsHref = `${basePath}/settings`;
  const shareText = `Join my Piñata gift circle: ${shareUrl}`;
  const requestCount = view.accessRequests.length;

  const nav: NavItem[] = [
    { href: basePath, label: 'Wishes', icon: 'ledger', current: true },
    { href: draftHref, label: 'Add', icon: 'add' },
    { href: settingsHref, label: 'Settings', icon: 'settings' },
  ];

  return (
    <Screen
      title="Your wishes"
      circle={{ name: view.name, role: 'owner' }}
      nav={nav}
      menu={menu}
    >
      {/* The rail is the last child: from 64rem CSS lifts it beside the ledger as a sticky summary,
          while mobile keeps the ledger first and the circle link last. */}
      <div className="pn-stack pn-cols">
        <div className="pn-stack">
          {requestCount > 0 && (
            <Panel as="section" className="pn-stack" tone="open">
              <h2>{requestCount === 1 ? '1 person is asking to join' : `${requestCount} people are asking to join`}</h2>
              <p className="pn-small">They opened your link and asked to join. Let in the people you know.</p>
              <ul className="pn-list">
                {view.accessRequests.map((request) => (
                  <li key={request.id}>
                    <div className="pn-between">
                      <p><strong>{request.requesterName}</strong></p>
                      <form method="post" action={`${basePath}/requests`} className="pn-actions">
                        <input type="hidden" name="requestId" value={request.id} />
                        <button type="submit" name="intent" value="accept" className="pn-button pn-button-secondary">Let them in</button>
                        <button type="submit" name="intent" value="reject" className="pn-button pn-button-quiet">Not now</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel as="section" className="pn-stack" aria-labelledby="share-heading">
            <h2 id="share-heading">Invite your friends</h2>
            <p className="pn-small pn-muted">Send this link to your group. Friends ask to join from it, and you let them in here. They plan the gift without you seeing who buys what.</p>
            <p className="pn-small pn-share-url"><a className="pn-link" href={shareUrl}>{shareUrl}</a></p>
            <div className="pn-actions">
              <a className="pn-button pn-button-primary" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}>Share on WhatsApp</a>
              <button type="button" className="pn-button pn-button-secondary" data-share-url={shareUrl} data-share-text={shareText}>Copy link</button>
            </div>
          </Panel>

          <div className="pn-between">
            <h2>Your list</h2>
            <a className="pn-button pn-button-secondary" href={draftHref}>Add a wish</a>
          </div>

          <section className="pn-stack" aria-label="Your wishes">
            {view.items.length === 0 ? (
              <EmptyState title="No wishes yet">
                Start with something you would love. Add a wish, then check the details before confirming it.
              </EmptyState>
            ) : (
              <ul className="pn-list">
                {view.items.map((item) => (
                  <li key={item.id}>
                    <Panel className="pn-panel-tight pn-stack" tone="human">
                      <div className="pn-item-lead">
                        {item.hasPhoto && <ItemPhoto basePath={basePath} itemId={item.id} />}
                        <div className="pn-item-head">
                          <h3 className="pn-item-title">
                            <Cta href={`${basePath}/items/${encodeURIComponent(item.id)}`} size="title">
                              {item.title}
                            </Cta>
                          </h3>
                          {item.retailer !== null && <p className="pn-small pn-muted">{item.retailer}</p>}
                        </div>
                      </div>
                      <div className="pn-between">
                        <p className={item.price === null ? 'pn-muted' : 'pn-price'}>
                          {item.price ?? 'Price not added'}
                        </p>
                        <Badge tone={item.confirmed ? 'done' : 'open'}>
                          {item.confirmed ? 'On your list' : 'Check and confirm'}
                        </Badge>
                      </div>
                    </Panel>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Panel className="pn-stack" as="section" aria-labelledby="prefs-heading">
            <h2 id="prefs-heading">Your sizes and preferences</h2>
            <p className="pn-small pn-muted">Friends in every circle for you can see these. They help with clothes, rings and colours.</p>
            {attributeNotice !== undefined && <Notice kind="error">{attributeNotice}</Notice>}
            {view.attributes.length === 0 ? (
              <p className="pn-muted">No sizes or preferences added yet.</p>
            ) : (
              <ul className="pn-list">
                {view.attributes.map((attribute) => (
                  <li key={attribute.id} className="pn-between">
                    <AttributeList items={[attribute]} />
                    <form method="post" action={`${basePath}/attributes`}>
                      <input type="hidden" name="intent" value="remove" />
                      <input type="hidden" name="attributeId" value={attribute.id} />
                      <Button type="submit" variant="quiet">Remove</Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <details className="pn-stack pn-stack-sm" open={attributeNotice !== undefined}>
              <summary>Add a size or preference</summary>
              <form method="post" action={`${basePath}/attributes`} className="pn-stack pn-stack-sm">
                <input type="hidden" name="intent" value="add" />
                <div className="pn-field">
                  <label htmlFor="pref-kind">What is it?</label>
                  <select className="pn-input" id="pref-kind" name="kind" defaultValue="shoe_size">
                    {ATTRIBUTE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <Field label="Value" name="valueText" id="pref-value" type="text" required maxLength={80} placeholder="Like 8, M or forest green" />
                <div className="pn-actions">
                  <Button type="submit" variant="secondary">Add</Button>
                </div>
              </form>
            </details>
          </Panel>

        </div>

        <aside className="pn-rail" aria-label="Circle summary">
          <Panel className="pn-stack">
            <h2>The day</h2>
            <div className="pn-stack pn-stack-sm">
              <p>{view.occasion}</p>
              {view.birthday !== null && <p className="pn-small">Birthday: {view.birthday}</p>}
              {view.eventDate === null
                ? <p className="pn-small pn-muted">No party date yet. Add one so friends know when to have the gift ready.</p>
                : <DateLine date={view.eventDate} label={view.eventDateLabel} countdown={view.countdown} />}
            </div>
            <EventDateForm basePath={basePath} defaultValue={eventDateDraft ?? view.eventDate} notice={notice} submitVariant="secondary" role="owner" />
            <p className="pn-small"><a className="pn-link" href={settingsHref}>AI settings</a></p>
          </Panel>
        </aside>
      </div>
    </Screen>
  );
}

/**
 * One wish in the owner's own projection: what they asked for, and nothing about who has
 * claimed or pooled it. The owner route builds this from `ownerCircleView`, which has already
 * had the coordination columns removed.
 */
export function OwnerItemScreen({ item, basePath, circle, notice }: {
  item: OwnerItemView;
  basePath: string;
  circle: CircleContext;
  notice?: string;
}) {
  const itemPath = `${basePath}/items/${encodeURIComponent(item.id)}`;
  const nav: NavItem[] = [
    { href: basePath, label: 'Wishes', icon: 'ledger', current: true },
    { href: `${basePath}/draft`, label: 'Add', icon: 'add' },
    { href: `${basePath}/settings`, label: 'Settings', icon: 'settings' },
  ];

  return (
    <Screen
      title={item.title}
      backHref={basePath}
      backLabel="Back to your wishes"
      circle={circle}
      nav={nav}
    >
      <div className="pn-stack pn-measure">
        <Panel className="pn-stack" tone="human">
          <h2>Your wish</h2>
          {item.hasPhoto && <ItemPhoto basePath={basePath} itemId={item.id} large />}
          <div className="pn-between">
            <p className={item.price === null ? 'pn-muted' : 'pn-price'}>{item.price ?? 'Price not added'}</p>
            <Badge tone={item.confirmed ? 'done' : 'open'}>
              {item.confirmed ? 'On your list' : 'Check and confirm'}
            </Badge>
          </div>
          {item.retailer !== null && <p className="pn-small pn-muted">{item.retailer}</p>}
          {item.editable && <PhotoUploadForm basePath={basePath} itemId={item.id} hasPhoto={item.hasPhoto} />}
        </Panel>
        {notice !== undefined && <Notice kind="error">{notice}</Notice>}
        {item.editable ? (
          <>
            <Panel as="section" className="pn-stack" aria-labelledby="edit-heading">
              <h2 id="edit-heading">Change this wish</h2>
              <form method="post" action={itemPath} className="pn-stack">
                <input type="hidden" name="intent" value="edit" />
                <Field label="Title" name="title" id="edit-title" type="text" required maxLength={200} defaultValue={item.title} />
                <Field label="Shop (optional)" name="retailer" id="edit-retailer" type="text" maxLength={200} defaultValue={item.retailer ?? undefined} />
                <AmountField label="Price (optional)" name="priceAmount" id="edit-price" currency={item.currency} defaultValue={item.priceInput} hint="Leave blank if you do not know it." />
                <div className="pn-actions">
                  <Button type="submit" variant="secondary">Save changes</Button>
                </div>
              </form>
            </Panel>
            <Panel as="section" className="pn-stack" aria-labelledby="remove-heading">
              <h2 id="remove-heading">Take it off your list</h2>
              <form method="post" action={itemPath} className="pn-stack">
                <input type="hidden" name="intent" value="remove" />
                <fieldset className="pn-stack pn-stack-sm">
                  <legend>Why?</legend>
                  <label><input type="radio" name="reason" value="no_longer_wants" defaultChecked /> I don’t want it any more</label>
                  <label><input type="radio" name="reason" value="bought_self" /> I bought it myself</label>
                  <label><input type="radio" name="reason" value="duplicate" /> It’s on the list twice</label>
                </fieldset>
                <p className="pn-small pn-muted">Friends see that it is off your list, so nobody buys it.</p>
                <div className="pn-actions">
                  <Button type="submit" variant="quiet">Take it off my list</Button>
                </div>
              </form>
            </Panel>
          </>
        ) : (
          <p className="pn-small pn-muted">This wish comes from your saved wishes. Change it there, from My circles.</p>
        )}
        <p className="pn-note">You choose what is on your list. How it gets bought stays with your friends until the gift is handed over.</p>
      </div>
    </Screen>
  );
}
