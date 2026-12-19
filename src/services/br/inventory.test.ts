import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw/http';
import {
  addInstances,
  deleteInstance,
  deletePurchase,
  listInstances,
  listPurchases,
  recordPurchase,
  setInstanceInUse,
  setInstanceStatus,
  updateInstanceNote,
  listPackOpenings,
  openPack,
  undoPackOpening,
} from './inventory';
import { REST, createTestClient, createTestServer } from '@/test/supabase';
import type { InstanceRow, PurchaseRow } from '@/lib/br/inventory-types';

vi.mock('@/lib/supabase', () => ({ supabase: null }));

const client = createTestClient();
const server = createTestServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const USER = 'user-1';

const purchaseRow: PurchaseRow = {
  id: 'p1',
  profile_id: USER,
  product_code: 'BR-01',
  quantity: 1,
  acquired_at: '2026-10-01',
  note: '',
  created_at: '2026-10-01T00:00:00Z',
};

const instanceRow: InstanceRow = {
  id: 'i1',
  profile_id: USER,
  item_id: 'tire:rw32',
  variant_product_code: 'BR-01',
  purchase_id: 'p1',
  opening_id: null,
  status: 'active',
  in_use: false,
  condition: null,
  note: '',
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-01T00:00:00Z',
};

/** Records every request MSW sees, in order. */
function recorder() {
  const calls: { method: string; path: string; query: URLSearchParams; body: unknown }[] = [];
  const record = async (request: Request) => {
    const url = new URL(request.url);
    const text = await request.text();
    calls.push({
      method: request.method,
      path: url.pathname,
      query: url.searchParams,
      body: text ? JSON.parse(text) : null,
    });
  };
  return { calls, record };
}

const profileOk = http.post(`${REST}/user_profiles`, () => new HttpResponse(null, { status: 201 }));

describe('listPurchases', () => {
  it('returns the user’s purchases newest acquisition first, mapped to camelCase', async () => {
    const { calls, record } = recorder();
    server.use(
      http.get(`${REST}/br_purchases`, async ({ request }) => {
        await record(request);
        return HttpResponse.json([purchaseRow]);
      }),
    );
    const purchases = await listPurchases(USER, client);
    expect(purchases).toEqual([
      {
        id: 'p1',
        profileId: USER,
        productCode: 'BR-01',
        quantity: 1,
        acquiredAt: '2026-10-01',
        note: '',
        createdAt: '2026-10-01T00:00:00Z',
      },
    ]);
    expect(calls[0].query.get('profile_id')).toBe(`eq.${USER}`);
    expect(calls[0].query.get('order')).toBe('acquired_at.desc,created_at.desc');
  });

  it('throws naming the action when the request fails', async () => {
    server.use(
      http.get(`${REST}/br_purchases`, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    await expect(listPurchases(USER, client)).rejects.toThrow('Could not load purchases: boom');
  });
});

describe('listInstances', () => {
  it('returns the user’s instances mapped to camelCase', async () => {
    server.use(http.get(`${REST}/br_instances`, () => HttpResponse.json([instanceRow])));
    const instances = await listInstances(USER, client);
    expect(instances).toEqual([
      {
        id: 'i1',
        profileId: USER,
        itemId: 'tire:rw32',
        variantProductCode: 'BR-01',
        purchaseId: 'p1',
        openingId: null,
        status: 'active',
        inUse: false,
        condition: null,
        note: '',
        createdAt: '2026-10-01T00:00:00Z',
        updatedAt: '2026-10-01T00:00:00Z',
      },
    ]);
  });
});

describe('recordPurchase', () => {
  it('ensures the profile, inserts the purchase, then one instance per mapped unit', async () => {
    const { calls, record } = recorder();
    server.use(
      http.post(`${REST}/user_profiles`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
      http.post(`${REST}/br_purchases`, async ({ request }) => {
        await record(request);
        return HttpResponse.json(purchaseRow, { status: 201 });
      }),
      http.post(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
    );

    const purchase = await recordPurchase(
      USER,
      { productCode: 'BR-01', acquiredAt: '2026-10-01', note: 'launch day' },
      client,
    );

    expect(purchase.id).toBe('p1');
    expect(calls.map((c) => c.path)).toEqual([
      '/rest/v1/user_profiles',
      '/rest/v1/br_purchases',
      '/rest/v1/br_instances',
    ]);
    expect(calls[1].body).toEqual({
      profile_id: USER,
      product_code: 'BR-01',
      acquired_at: '2026-10-01',
      note: 'launch day',
    });
    const rows = calls[2].body as {
      item_id: string;
      purchase_id: string;
      variant_product_code: string;
    }[];
    expect(rows.map((r) => r.item_id)).toEqual([
      'cowl:storm-falcon',
      'bumper:dual-blade',
      'tire:rw32',
      'tire:rw32',
      'tire:lw32',
      'tire:lw32',
      'chassis:alpha',
      'charger:ride-charger',
    ]);
    expect(new Set(rows.map((r) => r.purchase_id))).toEqual(new Set(['p1']));
    expect(new Set(rows.map((r) => r.variant_product_code))).toEqual(new Set(['BR-01']));
  });

  it('expands BR-10 into a single colosseum instance', async () => {
    const { calls, record } = recorder();
    server.use(
      profileOk,
      http.post(`${REST}/br_purchases`, () =>
        HttpResponse.json({ ...purchaseRow, product_code: 'BR-10' }, { status: 201 }),
      ),
      http.post(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
    );
    await recordPurchase(USER, { productCode: 'BR-10', acquiredAt: '2026-10-01' }, client);
    expect(calls[0].body).toEqual([
      {
        profile_id: USER,
        item_id: 'colosseum:fold-colosseum',
        variant_product_code: 'BR-10',
        purchase_id: 'p1',
      },
    ]);
  });

  it('refuses a product with no mapping before touching the database', async () => {
    await expect(
      recordPurchase(USER, { productCode: 'BR-99', acquiredAt: '2026-10-01' }, client),
    ).rejects.toThrow('Could not record purchase: BR-99 has no contents mapping');
  });

  it('deletes the purchase again when the instances cannot be written', async () => {
    const { calls, record } = recorder();
    server.use(
      profileOk,
      http.post(`${REST}/br_purchases`, () => HttpResponse.json(purchaseRow, { status: 201 })),
      http.post(`${REST}/br_instances`, () =>
        HttpResponse.json({ message: 'check violation' }, { status: 400 }),
      ),
      http.delete(`${REST}/br_purchases`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(
      recordPurchase(USER, { productCode: 'BR-01', acquiredAt: '2026-10-01' }, client),
    ).rejects.toThrow('Could not record purchase: check violation');
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('DELETE');
    expect(calls[0].query.get('id')).toBe('eq.p1');
  });
});

describe('addInstances', () => {
  it('ensures the profile and inserts the requested quantity without a purchase', async () => {
    const { calls, record } = recorder();
    server.use(
      http.post(`${REST}/user_profiles`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
      http.post(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
    );
    await addInstances(USER, { itemId: 'tire:rw32', variantProductCode: 'BR-03' }, 3, client);
    expect(calls[0].path).toBe('/rest/v1/user_profiles');
    expect(calls[1].body).toEqual(
      Array(3).fill({ profile_id: USER, item_id: 'tire:rw32', variant_product_code: 'BR-03' }),
    );
  });

  it('allows an unknown source', async () => {
    const { calls, record } = recorder();
    server.use(
      profileOk,
      http.post(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
    );
    await addInstances(USER, { itemId: 'tire:rw32', variantProductCode: null }, 1, client);
    expect(calls[0].body).toEqual([
      { profile_id: USER, item_id: 'tire:rw32', variant_product_code: null },
    ]);
  });

  it('rejects a quantity below one', async () => {
    await expect(
      addInstances(USER, { itemId: 'tire:rw32', variantProductCode: null }, 0, client),
    ).rejects.toThrow('Could not add items: quantity must be at least 1');
  });
});

describe('instance updates', () => {
  it('retires an instance with a note', async () => {
    const { calls, record } = recorder();
    server.use(
      http.patch(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await setInstanceStatus('i1', 'retired', 'cracked', client);
    expect(calls[0].query.get('id')).toBe('eq.i1');
    expect(calls[0].body).toMatchObject({ status: 'retired', note: 'cracked', in_use: false });
    expect(calls[0].body).toHaveProperty('updated_at');
  });

  it('reactivates without touching the note', async () => {
    const { calls, record } = recorder();
    server.use(
      http.patch(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await setInstanceStatus('i1', 'active', undefined, client);
    expect(calls[0].body).not.toHaveProperty('note');
    expect(calls[0].body).not.toHaveProperty('in_use');
    expect(calls[0].body).toMatchObject({ status: 'active' });
  });

  it.each([true, false])('sets the in-use mark to %s', async (inUse) => {
    const { calls, record } = recorder();
    server.use(
      http.patch(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await setInstanceInUse('i1', inUse, client);
    expect(calls[0].query.get('id')).toBe('eq.i1');
    expect(calls[0].body).toEqual({ in_use: inUse, updated_at: expect.any(String) });
  });

  it.each([
    [true, 'Could not mark item in use: nope'],
    [false, 'Could not mark item free: nope'],
  ])('names the failed in-use write (%s)', async (inUse, message) => {
    server.use(
      http.patch(`${REST}/br_instances`, () =>
        HttpResponse.json({ message: 'nope' }, { status: 400 }),
      ),
    );
    await expect(setInstanceInUse('i1', inUse, client)).rejects.toThrow(message);
  });

  it('updates the note', async () => {
    const { calls, record } = recorder();
    server.use(
      http.patch(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await updateInstanceNote('i1', 'spare', client);
    expect(calls[0].body).toMatchObject({ note: 'spare' });
  });

  it('names the failed action', async () => {
    server.use(
      http.patch(`${REST}/br_instances`, () =>
        HttpResponse.json({ message: 'nope' }, { status: 403 }),
      ),
    );
    await expect(setInstanceStatus('i1', 'retired', undefined, client)).rejects.toThrow(
      'Could not retire item: nope',
    );
  });
});

describe('deletes', () => {
  it('deletes one instance by id', async () => {
    const { calls, record } = recorder();
    server.use(
      http.delete(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await deleteInstance('i1', client);
    expect(calls[0].query.get('id')).toBe('eq.i1');
  });

  it('deletes one purchase by id and relies on the cascade for its instances', async () => {
    const { calls, record } = recorder();
    server.use(
      http.delete(`${REST}/br_purchases`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await deletePurchase('p1', client);
    expect(calls).toHaveLength(1);
    expect(calls[0].query.get('id')).toBe('eq.p1');
  });
});

describe('booster packs', () => {
  it('records a pack purchase with its pack count and no instances', async () => {
    const { calls, record } = recorder();
    server.use(
      profileOk,
      http.post(`${REST}/br_purchases`, async ({ request }) => {
        await record(request);
        return HttpResponse.json(
          { ...purchaseRow, product_code: 'BR-14', quantity: 12 },
          { status: 201 },
        );
      }),
      http.post(`${REST}/br_instances`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 201 });
      }),
    );
    const purchase = await recordPurchase(
      USER,
      { productCode: 'BR-14', acquiredAt: '2026-12-19', packs: 12 },
      client,
    );
    expect(purchase.quantity).toBe(12);
    expect(calls.map((c) => c.path)).toEqual(['/rest/v1/br_purchases']);
    expect(calls[0].body).toEqual({
      profile_id: USER,
      product_code: 'BR-14',
      quantity: 12,
      acquired_at: '2026-12-19',
      note: '',
    });
  });

  it('refuses a pack purchase with no valid pack count, and packs on a boxed product', async () => {
    for (const packs of [undefined, 0, 1.5, 101]) {
      await expect(
        recordPurchase(USER, { productCode: 'BR-14', acquiredAt: '2026-12-19', packs }, client),
      ).rejects.toThrow('the number of packs must be a whole number from 1 to 100');
    }
    await expect(
      recordPurchase(USER, { productCode: 'BR-01', acquiredAt: '2026-12-19', packs: 2 }, client),
    ).rejects.toThrow('Could not record purchase: BR-01 is not sold in packs');
  });

  it('opens a pack through the RPC with one item id per unit of the set', async () => {
    const { calls, record } = recorder();
    server.use(
      http.post(`${REST}/rpc/br_open_pack`, async ({ request }) => {
        await record(request);
        return HttpResponse.json('o1');
      }),
    );
    expect(await openPack({ id: 'p1', productCode: 'BR-14' }, '2', client)).toBe('o1');
    expect(calls[0].body).toEqual({
      p_purchase_id: 'p1',
      p_set_id: '2',
      p_item_ids: ['tire:lw32', 'tire:lw32', 'tire:rw32', 'tire:rw32'],
    });
  });

  it('refuses an unknown set before touching the database, and names a refused opening', async () => {
    await expect(openPack({ id: 'p1', productCode: 'BR-14' }, '9', client)).rejects.toThrow(
      'Could not open pack: BR-14 has no set 9',
    );
    server.use(
      http.post(`${REST}/rpc/br_open_pack`, () =>
        HttpResponse.json({ message: 'purchase p1 has no sealed pack left' }, { status: 400 }),
      ),
    );
    await expect(openPack({ id: 'p1', productCode: 'BR-14' }, '3', client)).rejects.toThrow(
      'Could not open pack: purchase p1 has no sealed pack left',
    );
  });

  it('undoes an opening by deleting its row', async () => {
    const { calls, record } = recorder();
    server.use(
      http.delete(`${REST}/br_pack_openings`, async ({ request }) => {
        await record(request);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await undoPackOpening('o1', client);
    expect(calls[0].query.get('id')).toBe('eq.o1');
  });

  it('lists the user’s openings oldest first, mapped to camelCase', async () => {
    const { calls, record } = recorder();
    server.use(
      http.get(`${REST}/br_pack_openings`, async ({ request }) => {
        await record(request);
        return HttpResponse.json([
          {
            id: 'o1',
            profile_id: USER,
            purchase_id: 'p1',
            variant_source: 'BR-14/3',
            opened_at: '2026-12-19',
            created_at: '2026-12-19T00:00:00Z',
          },
        ]);
      }),
    );
    expect(await listPackOpenings(USER, client)).toEqual([
      {
        id: 'o1',
        profileId: USER,
        purchaseId: 'p1',
        variantSource: 'BR-14/3',
        openedAt: '2026-12-19',
        createdAt: '2026-12-19T00:00:00Z',
      },
    ]);
    expect(calls[0].query.get('profile_id')).toBe(`eq.${USER}`);
    expect(calls[0].query.get('order')).toBe('opened_at.asc,created_at.asc');
  });
});
