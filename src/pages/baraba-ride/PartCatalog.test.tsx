import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { PartCatalog } from './PartCatalog';
import { ACCESSORIES, PARTS, PRODUCTS, PRODUCT_PARTS } from '@/lib/br/catalog';
import type { Part, Slot } from '@/lib/br/types';
import { SLOTS } from '@/lib/br/types';

const PROTOTYPE: Part = {
  id: 'bumper:prototype',
  slot: 'bumper',
  nameEn: 'Prototype',
  nameJa: 'プロトタイプ',
};

function renderParts(slot: Slot, parts: Part[] = PARTS) {
  return render(
    <MemoryRouter initialEntries={[`/baraba-ride/catalog/parts/${slot}`]}>
      <PartCatalog parts={parts} products={PRODUCTS} productParts={PRODUCT_PARTS} slot={slot} />
    </MemoryRouter>,
  );
}

function slotTabs() {
  return within(screen.getByRole('navigation', { name: 'Part slots' }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('PartCatalog', () => {
  it('offers one tab per slot, in slot order, linking to its address', () => {
    renderParts('cowl');
    const tabs = slotTabs().getAllByRole('link');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Cowls', 'Bumpers', 'Tires', 'Chassis']);
    expect(slotTabs().getByRole('link', { name: 'Tires' })).toHaveAttribute(
      'href',
      '/baraba-ride/catalog/parts/tire',
    );
  });

  it('marks the shown slot as current', () => {
    renderParts('chassis');
    expect(slotTabs().getByRole('link', { name: 'Chassis' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    for (const name of ['Cowls', 'Bumpers', 'Tires']) {
      expect(slotTabs().getByRole('link', { name })).not.toHaveAttribute('aria-current');
    }
  });

  it('shows only the parts of the chosen slot, under its heading', () => {
    renderParts('bumper');
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Bumpers']);

    const bumpers = screen.getByRole('region', { name: 'Bumpers' });
    expect(
      within(bumpers)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Dual Blade', 'Wide Shield', 'Mega Launcher', 'Razor Fin', 'Fiddler Edge']);
    expect(screen.queryByRole('heading', { name: 'Storm Falcon' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'H36' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Alpha' })).toBeNull();
  });

  it('lists no accessory in any slot, even though the mapping references them', () => {
    expect(ACCESSORIES.length).toBeGreaterThan(0);
    for (const slot of SLOTS) {
      renderParts(slot);
      for (const accessory of ACCESSORIES) {
        expect(screen.queryByRole('heading', { name: accessory.nameEn })).toBeNull();
      }
      expect(screen.queryByText(/charger/i)).toBeNull();
      expect(screen.queryByText(/colosseum/i)).toBeNull();
      cleanup();
    }
  });

  it('offers no tab for a slot that has no parts', () => {
    renderParts(
      'tire',
      PARTS.filter((p) => p.slot !== 'chassis'),
    );
    expect(slotTabs().queryByRole('link', { name: 'Chassis' })).toBeNull();
    expect(slotTabs().getByRole('link', { name: 'Tires' })).toBeInTheDocument();
  });

  it('explains each tire code under its name', () => {
    renderParts('tire');
    for (const [code, subtitle] of [
      ['RW32', 'Right Wing'],
      ['LW32', 'Left Wing'],
      ['H36', 'Horn'],
      ['C36', 'Claw'],
      ['B32', 'Blade'],
    ]) {
      const heading = screen.getByRole('heading', { name: code });
      expect(heading.nextElementSibling).toHaveTextContent(subtitle);
      expect(heading.nextElementSibling).toHaveClass('br-part-subtitle');
    }
  });

  it('groups a subtitle with its part name', () => {
    renderParts('tire');
    const heading = screen.getByRole('heading', { name: 'H36' });
    const block = heading.closest<HTMLElement>('.br-part-heading');
    expect(block).not.toBeNull();
    expect(within(block!).getByText('Horn')).toHaveClass('br-part-subtitle');
  });

  it('shows P32 and P36 with their provisional subtitle', () => {
    renderParts('tire');
    for (const name of ['P32', 'P36']) {
      const card = screen.getByRole('heading', { name }).closest('li')!;
      expect(card.querySelector('.br-part-subtitle')).toHaveTextContent('Plate');
    }
  });

  it('shows no subtitle for a part without one', () => {
    renderParts('cowl');
    const card = screen.getByRole('heading', { name: 'Storm Falcon' }).closest('li')!;
    expect(card.querySelector('.br-part-subtitle')).toBeNull();
  });

  it('lists the products containing a part, with quantities and links', () => {
    renderParts('tire');
    const sources = screen.getByRole('list', { name: 'H36 found in' });
    expect(
      within(sources)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'BR-02 Lash Stallion × 4',
      'BR-05 Lash Stallion × 4',
      'BR-07 Falcon Kit × 4',
      'BR-14 Random Tire Collection Vol.1 · Set 3 × 4',
      'BR-14 Random Tire Collection Vol.1 · Set 6 × 4',
    ]);
    expect(within(sources).getByRole('link', { name: 'BR-07 Falcon Kit' })).toHaveAttribute(
      'href',
      '/baraba-ride/catalog/products/BR-07',
    );
    expect(
      within(sources).getByRole('link', { name: 'BR-14 Random Tire Collection Vol.1 · Set 6' }),
    ).toHaveAttribute('href', '/baraba-ride/catalog/products/BR-14');
  });

  it('shows each booster pack set as its own variant, after earlier products', () => {
    renderParts('tire');
    const strip = (name: string) =>
      within(screen.getByRole('list', { name: `${name} variants` }))
        .getAllByRole('listitem')
        .map((li) => li.textContent);
    expect(strip('LW32').slice(-2)).toEqual(['BlueBR-14/2', 'YellowBR-14/5']);
    expect(strip('P36')).toEqual(['PurpleBR-14/1']);
  });

  it('notes parts that no product mapping references', () => {
    renderParts('bumper', [...PARTS, PROTOTYPE]);
    const card = screen.getByRole('heading', { name: 'Prototype' }).closest('li')!;
    expect(within(card).getByText('Source product unknown')).toBeInTheDocument();
    expect(screen.getAllByText('Source product unknown')).toHaveLength(1);
  });

  it('shows each variant of a part in product-code order, with colour and product', () => {
    vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', 'https://ik.imagekit.io/example');
    renderParts('cowl');
    const variants = within(screen.getByRole('list', { name: 'Storm Falcon variants' }));
    expect(variants.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'WhiteBR-01',
      'RedBR-04',
      'BlackBR-07',
      'BlueBR-12',
    ]);
    expect(variants.getByRole('img', { name: 'Storm Falcon, Red' }).getAttribute('src')).toMatch(
      /cm-extract:e-bgremove:w-256,c-at_max,bg-FFFFFF\/baraba_ride\/products\/BR_04\/3\.jpg$/,
    );
  });

  it('links a variant to the product it ships in', () => {
    renderParts('cowl');
    const variants = within(screen.getByRole('list', { name: 'Storm Falcon variants' }));
    expect(variants.getAllByRole('link')[2]).toHaveAttribute(
      'href',
      '/baraba-ride/catalog/products/BR-07',
    );
  });

  it('uses the first variant as the image of the part itself', () => {
    vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', 'https://ik.imagekit.io/example');
    renderParts('cowl');
    const card = screen.getByRole('heading', { name: 'Storm Falcon' }).closest('li')!;
    expect(within(card).getByRole('img', { name: 'Storm Falcon' }).getAttribute('src')).toBe(
      within(card).getByRole('img', { name: 'Storm Falcon, White' }).getAttribute('src'),
    );
  });

  it('shows a placeholder and no variants for a part with no recorded variant', () => {
    renderParts('bumper', [...PARTS, PROTOTYPE]);
    const card = screen.getByRole('heading', { name: 'Prototype' }).closest('li')!;
    expect(within(card).getByRole('img', { name: 'Prototype' })).toHaveClass(
      'br-image-placeholder',
    );
    expect(within(card).queryByRole('list', { name: 'Prototype variants' })).toBeNull();
  });
});
