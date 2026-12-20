import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { handleCircleGet, handleCirclePost } from '@/server/routes/circle';
import { issueSession, SESSION_COOKIE } from '@/server/auth/session';
import { loadDashboard } from '@/server/views/dashboard';
import { env } from '@/lib/env';
import { seedCircle, type CircleFixture } from '../leak/fixtures';

/**
 * UX review fixes (2026-12-20): the owner can correct or take back their own wish and keep their
 * sizes, the gift card is offered only to the people giving the gift, and a party date a friend
 * wrote stays off the owner's circles home. Fictional cast only: this repo is public.
 */

let fx: CircleFixture;
let slug: string;
beforeAll(async () => {
  fx = await seedCircle(process.env.DATABASE_URL_TEST!);
  slug = (await fx.db.prisma.circle.findUniqueOrThrow({ where: { id: fx.circleId } })).shareSlug;
});
afterAll(async () => { await fx?.db.disconnect(); });

const origin = new URL(env.CIRCLE_BASE_URL).origin;
function cookie(role: 'owner' | 'friend', userId = role === 'owner' ? fx.ownerUserId : fx.friendAUserId) {
  return `${SESSION_COOKIE}=${issueSession({ role, userId, circleId: fx.circleId })}`;
}
function get(path: string, auth: string) {
  return handleCircleGet(fx.db, new Request(`${origin}/c/${slug}${path}`, { headers: { cookie: auth } }), slug);
}
function post(path: string, fields: Record<string, string>, auth: string) {
  return handleCirclePost(fx.db, new Request(`${origin}/c/${slug}${path}`, {
    method: 'POST', headers: { cookie: auth, origin, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields),
  }), slug);
}

describe('the owner corrects and removes their own wish', () => {
  it('saves a new title, shop and price, and shows them on the owner page', async () => {
    const res = await post(`/items/${fx.itemOwnId}`, { intent: 'edit', title: 'Trail runners, size 9', retailer: 'Example shoe shop', priceAmount: '1750' }, cookie('owner'));
    expect(res.status).toBe(303);
    const row = await fx.db.prisma.item.findUniqueOrThrow({ where: { id: fx.itemOwnId } });
    expect(row.title).toBe('Trail runners, size 9');
    expect(row.retailer).toBe('Example shoe shop');
    expect(row.priceMinor).toBe(175000);
    const page = await (await get('', cookie('owner'))).text();
    expect(page).toContain('Trail runners, size 9');
  });

  it('answers a bad edit with the form and a plain notice, and changes nothing', async () => {
    const res = await post(`/items/${fx.itemOwnId}`, { intent: 'edit', title: '', retailer: '', priceAmount: '' }, cookie('owner'));
    expect(res.status).toBe(422);
    expect(await res.text()).toContain('Enter a title of up to 200 characters');
    const row = await fx.db.prisma.item.findUniqueOrThrow({ where: { id: fx.itemOwnId } });
    expect(row.title).toBe('Trail runners, size 9');
  });

  it('cannot reach a friend idea, and a friend cannot use the owner edit', async () => {
    expect((await post(`/items/${fx.itemSecretId}`, { intent: 'edit', title: 'Changed', retailer: '', priceAmount: '' }, cookie('owner'))).status).toBe(404);
    expect((await post(`/items/${fx.itemOwnId}`, { intent: 'edit', title: 'Changed', retailer: '', priceAmount: '' }, cookie('friend'))).status).toBe(404);
    const secret = await fx.db.prisma.item.findUniqueOrThrow({ where: { id: fx.itemSecretId } });
    expect(secret.title).not.toBe('Changed');
  });

  it('takes a wish off the list as a tombstone that friends still see', async () => {
    expect((await post(`/items/${fx.itemOwnId}`, { intent: 'remove' }, cookie('owner'))).status).toBe(422);
    const res = await post(`/items/${fx.itemOwnId}`, { intent: 'remove', reason: 'no_longer_wants' }, cookie('owner'));
    expect(res.status).toBe(303);
    const row = await fx.db.prisma.item.findUniqueOrThrow({ where: { id: fx.itemOwnId } });
    expect(row.status).toBe('tombstoned');
    expect(row.tombstoneReason).toBe('no_longer_wants');
    expect(await (await get('', cookie('owner'))).text()).not.toContain('Trail runners, size 9');
    const friendPage = await (await get(`/items/${fx.itemOwnId}`, cookie('friend'))).text();
    expect(friendPage).toContain('They no longer want this gift.');
  });
});

describe('the owner keeps their own sizes and preferences', () => {
  it('adds one, shows it to friends, and removes it again', async () => {
    const added = await post('/attributes', { intent: 'add', kind: 'shoe_size', valueText: 'UK 9' }, cookie('owner'));
    expect(added.status).toBe(303);
    const row = await fx.db.prisma.attribute.findFirstOrThrow({ where: { userId: fx.ownerUserId, valueText: 'UK 9' } });
    expect(await (await get('', cookie('friend'))).text()).toContain('UK 9');

    const removed = await post('/attributes', { intent: 'remove', attributeId: row.id }, cookie('owner'));
    expect(removed.status).toBe(303);
    expect(await fx.db.prisma.attribute.findUnique({ where: { id: row.id } })).toBeNull();
  });

  it('refuses a made-up kind with a notice, and refuses friends outright', async () => {
    const bad = await post('/attributes', { intent: 'add', kind: 'shirt_colour_secret', valueText: 'Red' }, cookie('owner'));
    expect(bad.status).toBe(422);
    expect(await bad.text()).toContain('Pick what it is');
    expect((await post('/attributes', { intent: 'add', kind: 'colour', valueText: 'Red' }, cookie('friend'))).status).toBe(404);
    const someone = await fx.db.prisma.attribute.findFirstOrThrow({ where: { userId: fx.ownerUserId } });
    expect((await post('/attributes', { intent: 'remove', attributeId: someone.id }, cookie('friend'))).status).toBe(404);
  });
});

describe('the gift card is offered to the people giving the gift', () => {
  it('lets a pool buyer write on the card, and tells everyone else how to join in', async () => {
    const item = await fx.db.prisma.item.create({
      data: { circleId: fx.circleId, addedByUserId: fx.ownerUserId, title: 'Picnic blanket', visibility: 'owner_visible', confirmed: true },
    });
    const started = await post(`/items/${item.id}`, { intent: 'create_pool', targetAmount: '120', currency: item.currency }, cookie('friend'));
    expect(started.status).toBe(303);

    expect((await get(`/items/${item.id}/card`, cookie('friend'))).status).toBe(200);
    expect(await (await get(`/items/${item.id}`, cookie('friend'))).text()).toContain(`/items/${item.id}/card`);

    const other = cookie('friend', fx.friendBUserId);
    expect((await get(`/items/${item.id}/card`, other)).status).toBe(404);
    const otherPage = await (await get(`/items/${item.id}`, other)).text();
    expect(otherPage).not.toContain(`/items/${item.id}/card`);
    expect(otherPage).toContain('chip in to the pool, and you can add your message to the card');
  });
});

describe('the owner circles home keeps a friend-set date secret', () => {
  it('shows the owner their own date, and no date once a friend wrote one', async () => {
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const session = { role: 'owner' as const, userId: fx.ownerUserId, circleId: fx.circleId, expiresAt };
    await fx.db.prisma.circle.update({ where: { id: fx.circleId }, data: { eventDate: new Date('2027-02-14T00:00:00.000Z'), eventDateSetByUserId: fx.ownerUserId } });
    const own = await loadDashboard(fx.db, session);
    expect(own?.owned.find((c) => c.id === fx.circleId)?.eventDate).toBe('2027-02-14');

    await fx.db.prisma.circle.update({ where: { id: fx.circleId }, data: { eventDate: new Date('2027-03-01T00:00:00.000Z'), eventDateSetByUserId: fx.friendAUserId } });
    const blind = await loadDashboard(fx.db, session);
    expect(blind?.owned.find((c) => c.id === fx.circleId)?.eventDate).toBeNull();
    expect(JSON.stringify(blind)).not.toContain('2027-03-01');

    // The friend's own home still shows it.
    const friend = await loadDashboard(fx.db, { role: 'friend', userId: fx.friendAUserId, circleId: fx.circleId, expiresAt });
    expect(friend?.forOthers.find((c) => c.id === fx.circleId)?.eventDate).toBe('2027-03-01');
  });
});
