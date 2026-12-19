import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ProductDetail } from './ProductDetail';
import {
  ACCESSORIES,
  PARTS,
  PRODUCTS,
  productAssortments,
  resolveProductAccessories,
  resolveProductParts,
} from '@/lib/br/catalog';
import type { ResolvedAccessory, ResolvedPart } from '@/lib/br/catalog';

const product = (code: string) => PRODUCTS.find((p) => p.code === code)!;

function renderDetail(code: string, mapped = true) {
  return render(
    <MemoryRouter initialEntries={[`/baraba-ride/catalog/products/${code}`]}>
      <ProductDetail product={product(code)} parts={mapped ? resolveProductParts(code) : null} />
    </MemoryRouter>,
  );
}

const ENDPOINT = 'https://ik.imagekit.io/example';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('ProductDetail', () => {
  it('shows the product facts and slot-level contents', () => {
    renderDetail('BR-01');
    expect(screen.getByRole('heading', { name: 'Storm Falcon' })).toBeInTheDocument();
    expect(screen.getByText('ストームファルコン')).toBeInTheDocument();
    expect(screen.getByText('Starter Set')).toBeInTheDocument();
    expect(screen.getByText('Upper')).toBeInTheDocument();

    const box = screen.getByRole('region', { name: 'In the box' });
    expect(within(box).getByText('Tire × 4')).toBeInTheDocument();
    expect(within(box).getByText('Ride Charger × 1')).toBeInTheDocument();
  });

  it('lists the named cowl, bumper, tires and chassis of a mapped product', () => {
    renderDetail('BR-01');
    const named = screen.getByRole('region', { name: 'Named parts' });
    const items = within(named)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(items).toEqual([
      'Cowl Storm Falcon × 1 · White',
      'Bumper Dual Blade × 1 · Red',
      'Tire RW32 × 2 · Red',
      'Tire LW32 × 2 · Red',
      'Chassis Alpha × 1 · Red',
    ]);
  });

  it('shows every recorded shot in order, each opening the full shot', () => {
    vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', ENDPOINT);
    renderDetail('BR-01');
    const shots = within(screen.getByRole('list', { name: 'Product shots' })).getAllByRole('img');
    expect(shots.map((img) => img.getAttribute('alt'))).toEqual(
      [1, 2, 3, 4, 5].map((n) => `Storm Falcon, shot ${n} of 5`),
    );
    expect(shots.map((img) => img.getAttribute('src'))).toEqual(
      [1, 2, 3, 4, 5].map(
        (n) => `${ENDPOINT}/tr:w-480,c-at_max/baraba_ride/products/BR_01/${n}.jpg`,
      ),
    );
    expect(shots[2].closest('a')).toHaveAttribute(
      'href',
      `${ENDPOINT}/tr:w-1200,c-at_max/baraba_ride/products/BR_01/3.jpg`,
    );
  });

  it('shows shot placeholders, unlinked, when the image CDN is not configured', () => {
    renderDetail('BR-07');
    const shots = within(screen.getByRole('list', { name: 'Product shots' })).getAllByRole('img');
    expect(shots).toHaveLength(4);
    for (const shot of shots) {
      expect(shot.tagName).toBe('SPAN');
      expect(shot.closest('a')).toBeNull();
    }
  });

  it('pictures a named part with its variant crop and colour', () => {
    vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', ENDPOINT);
    renderDetail('BR-07');
    const named = screen.getByRole('region', { name: 'Named parts' });
    const cowl = within(named).getByRole('img', { name: 'Storm Falcon, Black' });
    expect(cowl.getAttribute('src')).toMatch(
      /tr:x-\d+,y-\d+,w-\d+,h-\d+,cm-extract:e-bgremove:w-256,c-at_max,bg-FFFFFF\/baraba_ride\/products\/BR_07\/3\.jpg$/,
    );
  });

  it('lists a named part without a variant by name and quantity only', () => {
    const parts = resolveProductParts('BR-01')!.map(({ part, quantity }) => ({ part, quantity }));
    render(
      <MemoryRouter>
        <ProductDetail product={product('BR-01')} parts={parts} />
      </MemoryRouter>,
    );
    const named = screen.getByRole('region', { name: 'Named parts' });
    expect(within(named).queryByRole('img')).toBeNull();
    expect(within(named).getAllByRole('listitem')[0].textContent).toBe('Cowl Storm Falcon × 1');
  });

  it('shows only slot-level counts for an unmapped product', () => {
    renderDetail('BR-01', false);
    expect(screen.getByRole('region', { name: 'In the box' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Named parts' })).toBeNull();
    expect(screen.queryByText(/Dual Blade/)).toBeNull();
  });

  describe('a part-bearing product whose page prints only a body label', () => {
    const part = (id: string, quantity: number): ResolvedPart => ({
      part: PARTS.find((p) => p.id === id)!,
      quantity,
    });
    const machine = [
      part('cowl:storm-falcon', 1),
      part('bumper:dual-blade', 1),
      part('tire:rw32', 2),
      part('tire:lw32', 2),
      part('chassis:alpha', 1),
    ];
    const charger: ResolvedAccessory = {
      accessory: ACCESSORIES.find((a) => a.id === 'charger:ride-charger')!,
      quantity: 1,
    };
    const renderBodyOnly = (
      parts: ResolvedPart[] | null,
      accessories: ResolvedAccessory[] | null = null,
    ) =>
      render(
        <MemoryRouter>
          <ProductDetail product={product('BR-11')} parts={parts} accessories={accessories} />
        </MemoryRouter>,
      );
    const boxItems = () =>
      within(screen.getByRole('region', { name: 'In the box' }))
        .getAllByRole('listitem')
        .map((li) => li.textContent);

    it('shows slot counts from its mapping, not the body label', () => {
      renderBodyOnly(machine, [charger]);
      expect(boxItems()).toEqual([
        'Cowl × 1',
        'Bumper × 1',
        'Tire × 4',
        'Chassis × 1',
        'Ride Charger × 1',
      ]);
      expect(screen.queryByText(/Main unit/)).toBeNull();
    });

    it('says the contents are not yet published when it has no mapping', () => {
      renderBodyOnly(null);
      const box = screen.getByRole('region', { name: 'In the box' });
      expect(within(box).getByText('Contents not yet published.')).toBeInTheDocument();
      expect(within(box).queryByRole('listitem')).toBeNull();
      expect(screen.queryByRole('region', { name: 'Named parts' })).toBeNull();
    });

    it('keeps the printed contents of a tool', () => {
      renderDetail('BR-10');
      expect(boxItems()).toEqual(['Main unit × 1']);
    });

    it('shows an accessory remark with the accessory', () => {
      renderBodyOnly(machine, [{ ...charger, remarks: 'Includes a Joint Lever.' }]);
      expect(boxItems()).toContain('Ride Charger × 1 · Includes a Joint Lever.');
    });
  });

  it('shows the committed BR-10 colosseum colour on its printed line', () => {
    render(
      <MemoryRouter>
        <ProductDetail
          product={product('BR-10')}
          parts={resolveProductParts('BR-10')}
          accessories={resolveProductAccessories('BR-10')}
        />
      </MemoryRouter>,
    );
    const box = within(screen.getByRole('region', { name: 'In the box' }));
    expect(box.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Main unit × 1 · Black',
    ]);
  });

  it('shows the committed BR-12 box from its mapping, with its colours and add-on', () => {
    render(
      <MemoryRouter>
        <ProductDetail
          product={product('BR-12')}
          parts={resolveProductParts('BR-12')}
          accessories={resolveProductAccessories('BR-12')}
        />
      </MemoryRouter>,
    );
    const box = within(screen.getByRole('region', { name: 'In the box' }))
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(box).toEqual([
      'Cowl × 1',
      'Bumper × 1',
      'Tire × 4',
      'Chassis × 1',
      'Ride Charger × 1 · Blue · with Joint Lever',
      'Fold Colosseum × 1 · White',
    ]);
  });

  it('joins an accessory remark to its printed line on a printed-contents product', () => {
    const charger: ResolvedAccessory = {
      accessory: ACCESSORIES.find((a) => a.id === 'charger:ride-charger')!,
      quantity: 1,
      remarks: 'Orange lever.',
    };
    render(
      <MemoryRouter>
        <ProductDetail
          product={product('BR-01')}
          parts={resolveProductParts('BR-01')}
          accessories={[charger]}
        />
      </MemoryRouter>,
    );
    const box = within(screen.getByRole('region', { name: 'In the box' }));
    expect(box.getByText(/Ride Charger × 1/).textContent).toBe('Ride Charger × 1 · Orange lever.');
  });

  it('shows a part remark after the part, and nothing when there is none', () => {
    const parts = resolveProductParts('BR-01')!.map((line, i) =>
      i === 0 ? { ...line, remarks: 'Bonus sticker' } : line,
    );
    render(
      <MemoryRouter>
        <ProductDetail product={product('BR-01')} parts={parts} />
      </MemoryRouter>,
    );
    const items = within(screen.getByRole('region', { name: 'Named parts' }))
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(items[0]).toBe('Cowl Storm Falcon × 1 · White · Bonus sticker');
    expect(items[1]).toBe('Bumper Dual Blade × 1 · Red');
  });

  it('links to the official product page', () => {
    renderDetail('BR-01');
    const link = screen.getByRole('link', { name: /Official product page/ });
    expect(link).toHaveAttribute('href', 'https://toy.bandai.co.jp/ja/item/01_21000/');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('links to the official instruction manual in a new tab', () => {
    renderDetail('BR-01');
    const link = screen.getByRole('link', { name: /Instruction manual/ });
    expect(link).toHaveAttribute('href', 'https://toy.bandai.co.jp/manuals/pdf.php?id=2852278');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('shows no manual link for a product without one', () => {
    render(
      <MemoryRouter>
        <ProductDetail product={{ ...product('BR-01'), manualUrl: undefined }} parts={null} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: /Instruction manual/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Official product page/ })).toBeInTheDocument();
  });

  it('links back to the product list', () => {
    renderDetail('BR-01');
    expect(screen.getByRole('link', { name: /All products/ })).toHaveAttribute(
      'href',
      '/baraba-ride/catalog',
    );
  });

  describe('booster pack sets', () => {
    const renderPack = (assortments = productAssortments('BR-14')) =>
      render(
        <MemoryRouter>
          <ProductDetail
            product={product('BR-14')}
            parts={resolveProductParts('BR-14')}
            assortments={assortments}
          />
        </MemoryRouter>,
      );

    it('lists BR-14’s six sets in order, the first with its parts and remarks', () => {
      renderPack();
      const sets = screen.getByRole('list', { name: 'Sets' });
      const names = within(sets)
        .getAllByText(/^Set \d · /)
        .map((el) => el.textContent);
      expect(names).toEqual([
        'Set 1 · Purple',
        'Set 2 · Blue',
        'Set 3 · Green',
        'Set 4 · Red',
        'Set 5 · Yellow',
        'Set 6 · Pink',
      ]);
      expect(screen.getByText(/Each pack holds one of these sets/)).toBeInTheDocument();
      const first = within(screen.getByRole('list', { name: 'Set 1 parts' }));
      expect(first.getByText(/P32 × 2/)).toBeInTheDocument();
      expect(first.getByText(/P36 × 2/)).toBeInTheDocument();
      expect(within(sets).getByText(/rare set/)).toBeInTheDocument();
    });

    it('shows each set part with its set’s colour and variant image', () => {
      vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', ENDPOINT);
      renderPack();
      const red = within(screen.getByRole('list', { name: 'Set 4 parts' }));
      expect(red.getByText(/C36 × 4/)).toHaveTextContent('· Red');
      expect(red.getByRole('img', { name: 'C36, Red' })).toHaveAttribute(
        'src',
        expect.stringContaining('/baraba_ride/products/BR_14/1.jpg'),
      );
    });

    it('shows only printed contents for a booster pack with no sets mapped', () => {
      renderPack([]);
      expect(screen.queryByRole('list', { name: 'Sets' })).toBeNull();
      expect(
        within(screen.getByRole('region', { name: 'In the box' })).getByText('Tire × 4'),
      ).toBeInTheDocument();
    });
  });
});
