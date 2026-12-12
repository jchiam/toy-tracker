import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ProductCatalog } from './ProductCatalog';
import { PRODUCTS } from '@/lib/br/catalog';

function renderCatalog() {
  return render(
    <MemoryRouter initialEntries={['/baraba-ride/catalog']}>
      <ProductCatalog products={PRODUCTS} />
    </MemoryRouter>,
  );
}

const listedCodes = () =>
  screen.queryAllByRole('link').map((link) => link.querySelector('.br-code')?.textContent);

// Expectations are derived from the committed catalog, so the weekly catalog
// update can add products without editing these tests. Each derived list is
// also pinned to known members, so an empty filter result cannot pass.
const codesWhere = (keep: (p: (typeof PRODUCTS)[number]) => boolean) =>
  PRODUCTS.filter(keep).map((p) => p.code);

const filter = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name });

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('ProductCatalog', () => {
  it('lists every product in code order', () => {
    renderCatalog();
    const listed = listedCodes();
    expect(listed).toEqual(PRODUCTS.map((p) => p.code));
    expect(listed.slice(0, 14)).toEqual([
      'BR-01',
      'BR-02',
      'BR-03',
      'BR-04',
      'BR-05',
      'BR-06',
      'BR-07',
      'BR-08',
      'BR-09',
      'BR-10',
      'BR-11',
      'BR-12',
      'BR-13',
      'BR-14',
    ]);
  });

  it('shows name, type, style, price and release date on each card', () => {
    renderCatalog();
    const card = screen.getByRole('link', { name: /BR-07/ });
    expect(within(card).getByRole('heading', { name: 'Falcon Kit' })).toBeInTheDocument();
    expect(within(card).getByText('Booster Set')).toBeInTheDocument();
    expect(within(card).getByText('Spin')).toBeInTheDocument();
    expect(within(card).getByText('¥1,540 incl. tax')).toBeInTheDocument();
    expect(within(card).getByText('Sep 19, 2026')).toBeInTheDocument();
    expect(card).toHaveAttribute('href', '/baraba-ride/catalog/products/BR-07');
  });

  it('lists a tool without a style badge', () => {
    renderCatalog();
    const card = screen.getByRole('link', { name: /BR-10/ });
    expect(within(card).getByText('Tool')).toBeInTheDocument();
    expect(card.querySelector('.br-badge-style')).toBeNull();
  });

  it('labels the second-wave types', () => {
    renderCatalog();
    expect(
      within(screen.getByRole('link', { name: /BR-12/ })).getByText('Set'),
    ).toBeInTheDocument();
    const pack = screen.getByRole('link', { name: /BR-14/ });
    expect(within(pack).getByText('Booster Pack')).toBeInTheDocument();
    expect(pack.querySelector('.br-badge-style')).toBeNull();
  });

  it('filters by a second-wave type', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(filter('Type', 'Booster Pack'));
    expect(listedCodes()).toEqual(codesWhere((p) => p.type === 'booster-pack'));
    expect(listedCodes()).toContain('BR-14');
    await user.click(filter('Type', 'Set'));
    expect(listedCodes()).toEqual(codesWhere((p) => p.type === 'set'));
    expect(listedCodes()).toContain('BR-12');
  });

  it('filters by style', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(filter('Style', 'Spin'));
    expect(listedCodes()).toEqual(codesWhere((p) => p.style === 'spin'));
    expect(listedCodes()).toEqual(expect.arrayContaining(['BR-02', 'BR-05', 'BR-07']));
  });

  it('combines type and style filters', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(filter('Style', 'Spin'));
    await user.click(filter('Type', 'Starter Set'));
    expect(listedCodes()).toEqual(
      codesWhere((p) => p.style === 'spin' && p.type === 'starter-set'),
    );
    expect(listedCodes()).toEqual(expect.arrayContaining(['BR-02', 'BR-05']));
    expect(listedCodes()).not.toContain('BR-07');
  });

  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(filter('Type', 'Tool'));
    await user.click(filter('Style', 'Dash'));
    expect(screen.getByText('No products match these filters.')).toBeInTheDocument();
    expect(listedCodes()).toEqual([]);
  });

  it('restores the full list when filters are cleared', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(filter('Type', 'Tool'));
    await user.click(filter('Style', 'Dash'));
    await user.click(filter('Type', 'All'));
    await user.click(filter('Style', 'All'));
    expect(listedCodes()).toHaveLength(PRODUCTS.length);
  });

  it('shows the first shot of each product as its thumbnail', () => {
    vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', 'https://ik.imagekit.io/example');
    renderCatalog();
    for (const product of PRODUCTS) {
      const image = screen.getByRole('img', { name: `${product.code} ${product.nameEn}` });
      expect(image).toHaveAttribute(
        'src',
        `https://ik.imagekit.io/example/tr:w-480,c-at_max/baraba_ride/products/${product.code.replace('-', '_')}/1.jpg`,
      );
    }
  });

  it('shows a placeholder per product when the image CDN is not configured', () => {
    renderCatalog();
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(PRODUCTS.length);
    for (const image of images) expect(image).toHaveClass('br-image-placeholder');
  });
});
