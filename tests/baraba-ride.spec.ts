import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { signIn } from './helpers/session';

// Counts come from the committed catalog, so the weekly catalog update can add
// products without editing this spec.
const PRODUCTS: { code: string; style: string | null }[] = JSON.parse(
  readFileSync(new URL('../src/data/br/products.json', import.meta.url), 'utf8'),
);

// A 1x1 PNG served in place of every image CDN response.
const STUB_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test.beforeEach(async ({ page }) => {
  await signIn(page);
  // The seeded session is not a real one, so answer inventory reads locally.
  await page.route('**/rest/v1/br_*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  // A reused dev server has VITE_IMAGEKIT_URL_ENDPOINT set, so pages request the
  // live image CDN. Never let a spec reach it: part variant crops use the metered
  // e-bgremove transform, which can take longer than an expect timeout when cold.
  await page.route('https://ik.imagekit.io/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: STUB_PNG }),
  );
});

test('catalog lists the lineup and filters by style', async ({ page }) => {
  await page.goto('/baraba-ride');
  await expect(page).toHaveURL('/baraba-ride/catalog');
  const products = page.getByRole('region', { name: 'Products' });
  await expect(products.getByRole('link')).toHaveCount(PRODUCTS.length);
  await expect(products.getByRole('heading', { name: 'Fold Colosseum' })).toBeVisible();
  const tirePack = products.getByRole('link', { name: /BR-14/ });
  await expect(tirePack.getByText('Booster Pack')).toBeVisible();
  await expect(tirePack.locator('.br-badge-style')).toHaveCount(0);

  await page.getByRole('group', { name: 'Style' }).getByRole('button', { name: 'Spin' }).click();
  await expect(products.getByRole('link')).toHaveCount(
    PRODUCTS.filter((p) => p.style === 'spin').length,
  );
  await expect(products.getByRole('link', { name: /BR-07/ })).toBeVisible();
});

test('product detail shows named parts', async ({ page }) => {
  await page.goto('/baraba-ride/catalog');
  await page.getByRole('link', { name: /BR-07/ }).click();
  await expect(page).toHaveURL('/baraba-ride/catalog/products/BR-07');
  await expect(page.getByRole('heading', { name: 'Falcon Kit' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Named parts' })).toContainText('Mega Launcher');

  await page.getByRole('link', { name: /All products/ }).click();
  await expect(page).toHaveURL('/baraba-ride/catalog');
});

test('parts view shows one slot per tab and links to products', async ({ page }) => {
  await page.goto('/baraba-ride/catalog');
  await page.getByRole('link', { name: 'Parts', exact: true }).click();
  await expect(page).toHaveURL('/baraba-ride/catalog/parts/cowl');
  await expect(page.getByRole('heading', { name: 'Cowls' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bumpers' })).toHaveCount(0);

  const slots = page.getByRole('navigation', { name: 'Part slots' });
  await slots.getByRole('link', { name: 'Chassis' }).click();
  await expect(page).toHaveURL('/baraba-ride/catalog/parts/chassis');
  await expect(slots.getByRole('link', { name: 'Chassis' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await page
    .getByRole('list', { name: 'Alpha found in' })
    .getByRole('link', { name: 'BR-03 Fury Lizard' })
    .click();
  await expect(page).toHaveURL('/baraba-ride/catalog/products/BR-03');
  await expect(page.getByRole('heading', { name: 'Fury Lizard' })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL('/baraba-ride/catalog/parts/chassis');
  await page.goBack();
  await expect(page).toHaveURL('/baraba-ride/catalog/parts/cowl');
  await page.goBack();
  await expect(page).toHaveURL('/baraba-ride/catalog');
});

test('a part subtitle sits closer to its name than to its variants', async ({ page }) => {
  await page.goto('/baraba-ride/catalog/parts/tire');
  const heading = await page.getByRole('heading', { name: 'H36', exact: true }).boundingBox();
  const subtitle = await page
    .locator('.br-part-heading', { hasText: 'H36' })
    .getByText('Horn')
    .boundingBox();
  const strip = await page.getByRole('list', { name: 'H36 variants' }).boundingBox();
  expect(heading && subtitle && strip).toBeTruthy();
  const nameGap = subtitle!.y - (heading!.y + heading!.height);
  const stripGap = strip!.y - (subtitle!.y + subtitle!.height);
  expect(nameGap).toBeLessThan(stripGap);
});

test('segment navigation switches between Catalog, Inventory and Builds', async ({ page }) => {
  await page.goto('/baraba-ride/catalog');
  const segments = page.getByRole('navigation', { name: 'Segments' });
  await expect(segments.getByRole('link', { name: 'Catalog' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await segments.getByRole('link', { name: 'Inventory' }).click();
  await expect(page).toHaveURL('/baraba-ride/inventory');
  await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Inventory views' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Catalog views' })).toHaveCount(0);

  await segments.getByRole('link', { name: 'Builds' }).click();
  await expect(page).toHaveURL('/baraba-ride/builds');
  await expect(page.getByRole('heading', { name: 'Builds' })).toBeVisible();
  await expect(page.getByText(/No builds yet/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'New build' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Catalog views' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Inventory views' })).toHaveCount(0);

  await page.goBack();
  await expect(page).toHaveURL('/baraba-ride/inventory');
  await page.goBack();
  await expect(page).toHaveURL('/baraba-ride/catalog');
  await expect(page.getByRole('region', { name: 'Products' })).toBeVisible();
});

test('inventory sub-navigation switches between Items and Purchases', async ({ page }) => {
  await page.goto('/baraba-ride/inventory');
  const views = page.getByRole('navigation', { name: 'Inventory views' });
  await expect(views.getByRole('link', { name: 'Items' })).toHaveAttribute('aria-current', 'page');

  await views.getByRole('link', { name: 'Purchases' }).click();
  await expect(page).toHaveURL('/baraba-ride/inventory/purchases');
  await expect(page.getByRole('heading', { name: 'Purchases' })).toBeVisible();
  await expect(views.getByRole('link', { name: 'Purchases' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await page.goto('/baraba-ride/inventory/purchases');
  await expect(page.getByRole('heading', { name: 'Purchases' })).toBeVisible();

  await page.goto('/baraba-ride/inventory/nowhere');
  await expect(page).toHaveURL('/baraba-ride/inventory');
  await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible();
});

test('creating a build opens it as an empty plan', async ({ page }) => {
  const build = {
    id: '11111111-1111-4111-8111-111111111111',
    profile_id: '00000000-0000-4000-8000-000000000000',
    name: 'Silver idea',
    status: 'plan',
    note: '',
    created_at: '2026-10-06T00:00:00Z',
    updated_at: '2026-10-06T00:00:00Z',
  };
  let created = false;
  // Every write first upserts the profile row.
  await page.route('**/rest/v1/user_profiles*', (route) =>
    route.fulfill({ status: 201, contentType: 'application/json', body: '' }),
  );
  // The insert answers with the created row; reads return it from then on.
  await page.route('**/rest/v1/br_builds*', async (route) => {
    if (route.request().method() === 'POST') {
      created = true;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(build),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(created ? [{ ...build, br_build_parts: [] }] : []),
    });
  });

  await page.goto('/baraba-ride/builds');
  await page.getByRole('button', { name: 'New build' }).click();
  const dialog = page.getByRole('dialog', { name: 'New build' });
  await dialog.getByLabel('Name').fill('Silver idea');
  await dialog.getByRole('button', { name: 'Create build' }).click();

  await expect(page).toHaveURL(`/baraba-ride/builds/${build.id}`);
  await expect(page.getByRole('heading', { level: 2, name: /Silver idea/ })).toBeVisible();
  await expect(page.getByText('No build with that address.')).toHaveCount(0);
  const positions = page.getByRole('group', { name: 'Positions' });
  await expect(positions.getByRole('region')).toHaveCount(7);
  await expect(positions.getByText('Empty')).toHaveCount(7);

  await page.goto('/baraba-ride/builds/x/y');
  await expect(page).toHaveURL('/baraba-ride/builds');
});

test('a whole build row and a whole position card are clickable', async ({ page }) => {
  const build = {
    id: '22222222-2222-4222-8222-222222222222',
    profile_id: '00000000-0000-4000-8000-000000000000',
    name: 'Blue idea',
    status: 'plan',
    note: '',
    created_at: '2026-10-06T00:00:00Z',
    updated_at: '2026-10-06T00:00:00Z',
    br_build_parts: [],
  };
  await page.route('**/rest/v1/br_builds*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([build]) }),
  );

  await page.goto('/baraba-ride/builds');
  // Away from the name link: the row's far end, past the readiness text.
  const row = page.getByRole('list', { name: 'Builds' }).getByRole('listitem');
  const rowBox = (await row.boundingBox())!;
  await page.mouse.click(rowBox.x + rowBox.width - 4, rowBox.y + rowBox.height / 2);
  await expect(page).toHaveURL(`/baraba-ride/builds/${build.id}`);

  // Away from the Choose button: the card's top-right corner.
  const bumper = page.getByRole('region', { name: 'Bumper' });
  const cardBox = (await bumper.boundingBox())!;
  await page.mouse.click(cardBox.x + cardBox.width - 4, cardBox.y + 4);
  await expect(page.getByRole('dialog', { name: 'Choose: bumper' })).toBeVisible();
});

test('a position opens its picker from the keyboard', async ({ page }) => {
  const build = {
    id: '33333333-3333-4333-8333-333333333333',
    profile_id: '00000000-0000-4000-8000-000000000000',
    name: 'Keyboard idea',
    status: 'plan',
    note: '',
    created_at: '2026-10-06T00:00:00Z',
    updated_at: '2026-10-06T00:00:00Z',
    br_build_parts: [],
  };
  await page.route('**/rest/v1/br_builds*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([build]) }),
  );

  await page.goto(`/baraba-ride/builds/${build.id}`);
  const choose = page
    .getByRole('region', { name: 'Bumper' })
    .getByRole('button', { name: 'Choose' });
  // Tab forward until the position's single control holds focus.
  for (let i = 0; i < 30 && !(await choose.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(choose).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Choose: bumper' })).toBeVisible();
});

test('a built position opens the swap picker from its card', async ({ page }) => {
  const build = {
    id: '44444444-4444-4444-8444-444444444444',
    profile_id: '00000000-0000-4000-8000-000000000000',
    name: 'Built machine',
    status: 'built',
    note: '',
    created_at: '2026-10-06T00:00:00Z',
    updated_at: '2026-10-06T00:00:00Z',
    br_build_parts: [],
  };
  await page.route('**/rest/v1/br_builds*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([build]) }),
  );

  await page.goto(`/baraba-ride/builds/${build.id}`);
  // Away from the Swap button: the card's top-right corner.
  const cowl = page.getByRole('region', { name: 'Cowl' });
  await expect(cowl.getByRole('button', { name: 'Swap' })).toBeVisible();
  const cardBox = (await cowl.boundingBox())!;
  await page.mouse.click(cardBox.x + cardBox.width - 4, cardBox.y + 4);
  await expect(page.getByRole('dialog', { name: 'Swap: cowl' })).toBeVisible();
});

test("a position's links and Clear keep their own action", async ({ page }) => {
  const build = {
    id: '55555555-5555-4555-8555-555555555555',
    profile_id: '00000000-0000-4000-8000-000000000000',
    name: 'Missing parts',
    status: 'plan',
    note: '',
    created_at: '2026-10-06T00:00:00Z',
    updated_at: '2026-10-06T00:00:00Z',
    br_build_parts: [
      {
        position: 'cowl',
        item_id: 'cowl:storm-falcon',
        variant_product_code: null,
        instance_id: null,
      },
      {
        position: 'tire_fl',
        item_id: 'tire:h36',
        variant_product_code: 'BR-07',
        instance_id: null,
      },
    ],
  };
  const deletes: string[] = [];
  await page.route('**/rest/v1/user_profiles*', (route) =>
    route.fulfill({ status: 201, contentType: 'application/json', body: '' }),
  );
  await page.route('**/rest/v1/br_build_parts*', async (route) => {
    if (route.request().method() === 'DELETE') deletes.push(route.request().url());
    await route.fulfill({ status: 204, body: '' });
  });
  await page.route('**/rest/v1/br_builds*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([build]) }),
  );

  // Playwright fails the click if the stretched choose button covers the target.
  await page.goto(`/baraba-ride/builds/${build.id}`);
  await page.getByRole('region', { name: 'Cowl' }).getByRole('button', { name: 'Clear' }).click();
  await expect.poll(() => deletes.length).toBe(1);
  expect(deletes[0]).toContain('position=eq.cowl');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page
    .getByRole('region', { name: 'Front-left tire' })
    .getByRole('link', { name: 'BR-07' })
    .click();
  await expect(page).toHaveURL('/baraba-ride/catalog/products/BR-07');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('earlier query-string links reach their new addresses', async ({ page }) => {
  await page.goto('/baraba-ride?product=BR-01');
  await expect(page).toHaveURL('/baraba-ride/catalog/products/BR-01');
  await expect(page.getByRole('heading', { name: 'Storm Falcon' })).toBeVisible();

  await page.goto('/baraba-ride?view=parts');
  await expect(page).toHaveURL('/baraba-ride/catalog/parts/cowl');
  await expect(page.getByRole('heading', { name: 'Cowls' })).toBeVisible();
});

test('default redirects replace the history entry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Baraba Ride/ }).click();
  await expect(page).toHaveURL('/baraba-ride/catalog');
  await page.goBack();
  await expect(page).toHaveURL('/');

  await page.goto('/baraba-ride/nowhere');
  await expect(page).toHaveURL('/baraba-ride/catalog');
  await expect(page.getByRole('region', { name: 'Products' })).toBeVisible();
});

const chargerRow = (id: string, product: string) => ({
  id,
  profile_id: 'e2e',
  item_id: 'charger:ride-charger',
  variant_product_code: product,
  purchase_id: null,
  status: 'active',
  in_use: false,
  condition: null,
  note: '',
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
});

for (const width of [1280, 375]) {
  test(`inventory nesting reads as three levels at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/rest/v1/br_instances*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          chargerRow('c1', 'BR-01'),
          chargerRow('c2', 'BR-02'),
          chargerRow('c3', 'BR-12'),
        ]),
      }),
    );
    await page.goto('/baraba-ride/inventory');

    const item = page.locator('details.br-item-group', { hasText: 'Ride Charger' });
    const chevronTurn = (summary: ReturnType<typeof page.locator>) =>
      summary.evaluate((el) => getComputedStyle(el, '::before').transform);
    const itemSummary = item.locator('> summary');
    const closed = await chevronTurn(itemSummary);
    await itemSummary.click();
    // The chevron turns on a short transition, so poll for the change.
    await expect.poll(() => chevronTurn(itemSummary)).not.toBe(closed);

    const grey = item.locator('details.br-variant-group', { hasText: 'Grey' });
    await grey.locator('> summary').click();
    const name = await item.locator('.br-item-name').boundingBox();
    const colour = await grey.locator('.br-variant-name').boundingBox();
    const instance = grey.locator('.br-instance').first();
    const source = await instance.locator('.br-instance-source').boundingBox();
    expect(name && colour && source).toBeTruthy();

    // Each level is indented from its parent, and an instance's text lines up with its colour's.
    expect(colour!.x).toBeGreaterThan(name!.x);
    expect(Math.abs(source!.x - colour!.x)).toBeLessThanOrEqual(1);
    expect(await instance.evaluate((el) => getComputedStyle(el).borderLeftStyle)).toBe('solid');
    expect(
      await grey.locator('.br-variant-name').evaluate((el) => getComputedStyle(el).fontSize),
    ).not.toBe(await item.locator('.br-item-name').evaluate((el) => getComputedStyle(el).fontSize));

    // Instance actions stay quiet until hovered or focused.
    const retire = instance.getByRole('button', { name: 'Retire' });
    expect(await retire.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(
      'rgba(0, 0, 0, 0)',
    );

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}

test('navigation rows fit a phone-width viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/baraba-ride/catalog');
  await expect(page.getByRole('navigation', { name: 'Segments' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Catalog views' })).toBeVisible();
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await overflow()).toBeLessThanOrEqual(0);

  await page.goto('/baraba-ride/catalog/parts/cowl');
  await expect(page.getByRole('navigation', { name: 'Part slots' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('catalog loads images only from the app origin and the image CDN', async ({ page }) => {
  // The image CDN is only contacted when the server under test has
  // VITE_IMAGEKIT_URL_ENDPOINT set (a reused dev server); CI runs without it.
  const allowed = ['http://127.0.0.1:5175/', 'https://ik.imagekit.io/'];
  const disallowed: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (request.resourceType() === 'image' && !allowed.some((origin) => url.startsWith(origin))) {
      disallowed.push(url);
    }
  });

  await page.goto('/baraba-ride/catalog');
  await expect(page.getByRole('region', { name: 'Products' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'BR-01 Storm Falcon' })).toBeVisible();

  await page.goto('/baraba-ride/catalog/products/BR-01');
  await expect(page.getByRole('list', { name: 'Product shots' }).getByRole('img')).toHaveCount(5);

  await page.goto('/baraba-ride/catalog/parts/cowl');
  const variants = page.getByRole('list', { name: 'Storm Falcon variants' });
  await expect(variants).toBeVisible();

  // With the image CDN configured the variants are images cut out by the crop
  // and background-removal transform (answered by the stub in beforeEach); they
  // must load. Without it (CI) they are placeholders and there is nothing to load.
  for (const image of await variants.locator('img').all()) {
    await expect(image).toHaveAttribute(
      'src',
      /^https:\/\/ik\.imagekit\.io\/[^/]+\/tr:x-\d+,y-\d+,w-\d+,h-\d+,cm-extract:e-bgremove:/,
    );
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  }
  expect(disallowed).toEqual([]);
});
