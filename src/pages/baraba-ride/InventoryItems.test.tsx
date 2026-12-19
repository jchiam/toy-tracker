import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InventoryItems } from './InventoryItems';
import { MemoryRouter } from 'react-router';
import { claims } from '@/lib/br/builds';
import { TIRE_POSITIONS } from '@/lib/br/build-types';
import { claim, makeBuild } from '@/test/br-builds';
import { makeInstance, makeInventory, makePurchase } from '@/test/br-inventory';

// No committed part has both a differing Japanese name and a subtitle, so one
// test-only id resolves to such a part; every other id uses the real catalog.
vi.mock('@/lib/br/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/br/catalog')>();
  return {
    ...actual,
    resolveItem: (itemId: string) =>
      itemId === 'cowl:test-both'
        ? {
            kind: 'part' as const,
            part: {
              id: 'cowl:test-both',
              slot: 'cowl' as const,
              nameEn: 'Test Cowl',
              nameJa: 'テストカウル',
              subtitle: 'Test Gloss',
            },
          }
        : actual.resolveItem(itemId),
  };
});

afterEach(cleanup);

describe('InventoryItems', () => {
  it('groups owned items by slot then accessory kind with active and retired counts', () => {
    const inventory = makeInventory({
      instances: [
        makeInstance({ itemId: 'charger:ride-charger' }),
        makeInstance({ itemId: 'tire:rw32' }),
        makeInstance({ itemId: 'tire:rw32' }),
        makeInstance({ itemId: 'tire:rw32', status: 'retired' }),
        makeInstance({ itemId: 'cowl:storm-falcon' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    expect(
      screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(['Cowls', 'Tires', 'Chargers']);

    const tires = within(screen.getByRole('region', { name: 'Tires' }));
    expect(tires.getByText('RW32')).toBeInTheDocument();
    expect(tires.getByText('2 active')).toBeInTheDocument();
    expect(tires.getByText('1 retired')).toBeInTheDocument();

    const cowls = within(screen.getByRole('region', { name: 'Cowls' }));
    expect(cowls.getByText('1 active')).toBeInTheDocument();
    expect(cowls.queryByText(/retired/)).toBeNull();
  });

  it('expands an item to its instances', async () => {
    const inventory = makeInventory({
      purchases: [makePurchase({ id: 'p1', acquiredAt: '2026-09-20' })],
      instances: [
        makeInstance({ itemId: 'tire:rw32', purchaseId: 'p1' }),
        makeInstance({ itemId: 'tire:rw32', note: 'spare' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    await userEvent.click(screen.getByText('RW32'));
    const list = within(screen.getByRole('list', { name: 'RW32 instances' }));
    const rows = list.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('BR-01 Storm Falcon');
    expect(rows[0]).toHaveTextContent('Purchased Sep 20, 2026');
    expect(rows[1]).toHaveTextContent('BR-01 Storm Falcon');
    expect(rows[1]).toHaveTextContent('spare');
  });

  it('splits an item into variant rows with their own counts, no variant last', async () => {
    const inventory = makeInventory({
      instances: [
        makeInstance({ itemId: 'charger:ride-charger', variantProductCode: 'BR-01' }),
        makeInstance({ itemId: 'charger:ride-charger', variantProductCode: 'BR-02' }),
        makeInstance({ itemId: 'charger:ride-charger', variantProductCode: 'BR-12' }),
        makeInstance({ itemId: 'charger:ride-charger', variantProductCode: null, note: 'loose' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    const chargers = within(screen.getByRole('region', { name: 'Chargers' }));
    expect(chargers.getByText('4 active')).toBeInTheDocument();
    await userEvent.click(chargers.getByText('Ride Charger'));

    const variants = chargers.getByRole('list', { name: 'Ride Charger variants' });
    const rows = within(variants).getAllByRole('group');
    expect(rows.map((row) => row.querySelector('summary')?.textContent)).toEqual([
      'Blue · with Joint Lever1 active',
      'Grey2 active',
      'Colour not recorded1 active',
    ]);

    await userEvent.click(within(variants).getByText('Colour not recorded'));
    const loose = within(
      screen.getByRole('list', { name: 'Ride Charger, Colour not recorded, instances' }),
    );
    expect(loose.getAllByRole('listitem')).toHaveLength(1);
    expect(loose.getByText(/Unknown source/)).toBeInTheDocument();
  });

  it('splits tires from booster pack sets into rows by set colour', async () => {
    const inventory = makeInventory({
      instances: [
        makeInstance({ itemId: 'tire:lw32', variantProductCode: 'BR-14/2' }),
        makeInstance({ itemId: 'tire:lw32', variantProductCode: 'BR-14/5' }),
        makeInstance({ itemId: 'tire:lw32', variantProductCode: 'BR-14/2' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    const tires = within(screen.getByRole('region', { name: 'Tires' }));
    await userEvent.click(tires.getByText('LW32'));

    const variants = tires.getByRole('list', { name: 'LW32 variants' });
    const rows = within(variants).getAllByRole('group');
    expect(rows.map((row) => row.querySelector('summary')?.textContent)).toEqual([
      'Blue2 active',
      'Yellow1 active',
    ]);
  });

  it('shows a single recorded variant beside the item name and lists instances directly', async () => {
    const inventory = makeInventory({
      instances: [
        makeInstance({ itemId: 'charger:ride-charger', variantProductCode: 'BR-01' }),
        makeInstance({ itemId: 'charger:ride-charger', variantProductCode: 'BR-03' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    const chargers = within(screen.getByRole('region', { name: 'Chargers' }));
    expect(chargers.getByText('Grey')).toBeInTheDocument();
    await userEvent.click(chargers.getByText('Ride Charger'));
    expect(chargers.queryByRole('list', { name: 'Ride Charger variants' })).toBeNull();
    expect(
      within(chargers.getByRole('list', { name: 'Ride Charger instances' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(2);
  });

  it('routes retire, reactivate and delete to the inventory actions', async () => {
    const inventory = makeInventory(
      {
        instances: [
          makeInstance({ id: 'a', itemId: 'tire:rw32' }),
          makeInstance({ id: 'b', itemId: 'tire:rw32', status: 'retired' }),
        ],
      },
      (fn) => vi.fn(fn) as typeof fn,
    );
    render(<InventoryItems inventory={inventory} />);
    await userEvent.click(screen.getByText('RW32'));

    await userEvent.click(screen.getByRole('button', { name: 'Retire' }));
    await userEvent.type(screen.getByLabelText('Reason (optional)'), 'cracked');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm retire' }));
    expect(inventory.actions.setInstanceStatus).toHaveBeenCalledWith('a', 'retired', 'cracked');

    await userEvent.click(screen.getByRole('button', { name: 'Reactivate' }));
    expect(inventory.actions.setInstanceStatus).toHaveBeenCalledWith('b', 'active');

    await userEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(inventory.actions.deleteInstance).toHaveBeenCalledWith('a');
  });

  describe('sub-labels', () => {
    const summaryOf = (name: string) =>
      screen.getByText(name, { selector: '.br-item-name' }).closest('summary')!;

    it("shows a tire's subtitle and no Japanese name equal to its code", () => {
      render(
        <InventoryItems
          inventory={makeInventory({ instances: [makeInstance({ itemId: 'tire:rw32' })] })}
        />,
      );
      const summary = summaryOf('RW32');
      expect(within(summary).getByText('Right Wing')).toBeInTheDocument();
      expect(summary.querySelector('.br-name-ja')).toBeNull();
    });

    it('shows only the Japanese name for a part without a subtitle', () => {
      render(
        <InventoryItems
          inventory={makeInventory({ instances: [makeInstance({ itemId: 'cowl:storm-falcon' })] })}
        />,
      );
      const summary = summaryOf('Storm Falcon');
      expect(within(summary).getByText('ストームファルコン')).toBeInTheDocument();
      expect(summary.querySelector('.br-part-subtitle')).toBeNull();
    });

    it("shows B32's provisional subtitle", () => {
      render(
        <InventoryItems
          inventory={makeInventory({
            instances: [makeInstance({ itemId: 'tire:b32', variantProductCode: 'BR-11' })],
          })}
        />,
      );
      const summary = summaryOf('B32');
      expect(within(summary).getByText('Blade')).toBeInTheDocument();
      expect(summary.querySelector('.br-name-ja')).toBeNull();
    });

    it('shows only the Japanese name for an accessory', () => {
      render(
        <InventoryItems
          inventory={makeInventory({
            instances: [makeInstance({ itemId: 'charger:ride-charger' })],
          })}
        />,
      );
      const summary = summaryOf('Ride Charger');
      expect(within(summary).getByText('ライドチャージャー')).toBeInTheDocument();
      expect(summary.querySelector('.br-part-subtitle')).toBeNull();
    });

    it('shows the Japanese name before the subtitle when a part has both', () => {
      render(
        <InventoryItems
          inventory={makeInventory({
            instances: [makeInstance({ itemId: 'cowl:test-both', variantProductCode: null })],
          })}
        />,
      );
      const labels = [...summaryOf('Test Cowl').querySelectorAll('.br-name-ja, .br-part-subtitle')];
      expect(labels.map((label) => label.textContent)).toEqual(['テストカウル', 'Test Gloss']);
    });
  });

  it('shows the empty state with calls to action', () => {
    render(<InventoryItems inventory={makeInventory()} />);
    expect(screen.getByText(/Your inventory is empty/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Record purchase' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add items' })).toBeInTheDocument();
  });

  it('shows a loading state and no empty message while loading', () => {
    render(<InventoryItems inventory={makeInventory({ loading: true })} />);
    expect(screen.getByText('Loading inventory...')).toBeInTheDocument();
    expect(screen.queryByText(/Your inventory is empty/)).toBeNull();
  });

  it('shows the error instead of the empty message and keeps shown data', () => {
    render(
      <InventoryItems
        inventory={makeInventory({
          error: 'Could not load inventory: down',
          instances: [makeInstance({ itemId: 'tire:rw32' })],
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load inventory: down');
    expect(screen.queryByText(/Your inventory is empty/)).toBeNull();
    expect(screen.getByText('RW32')).toBeInTheDocument();
  });

  it('keeps instances of an id the catalog no longer knows under Unknown items', () => {
    render(
      <InventoryItems
        inventory={makeInventory({ instances: [makeInstance({ itemId: 'cowl:ghost' })] })}
      />,
    );
    const unknown = within(screen.getByRole('region', { name: 'Unknown items' }));
    expect(unknown.getByText('cowl:ghost')).toBeInTheDocument();
  });

  it('opens the purchase and add dialogs from the toolbar', async () => {
    render(<InventoryItems inventory={makeInventory()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Record purchase' }));
    expect(screen.getByRole('dialog', { name: 'Record a purchase' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Add items' }));
    expect(screen.getByRole('dialog', { name: 'Add items' })).toBeInTheDocument();
  });
});

describe('InventoryItems with build claims', () => {
  it('shows in-builds and free counts for an item with held instances', () => {
    const tires = Array.from({ length: 6 }, () => makeInstance({ itemId: 'tire:h36' }));
    const built = makeBuild({
      status: 'built',
      parts: TIRE_POSITIONS.map((position, n) => claim(position, tires[n])),
    });
    const inventory = makeInventory({
      instances: [...tires, makeInstance({ itemId: 'tire:h36', status: 'retired' })],
    });
    render(
      <MemoryRouter>
        <InventoryItems inventory={inventory} claims={claims([built])} />
      </MemoryRouter>,
    );

    const group = within(screen.getByRole('region', { name: 'Tires' }));
    expect(group.getByText('6 active')).toBeInTheDocument();
    expect(group.getByText('4 in builds')).toBeInTheDocument();
    expect(group.getByText('2 free')).toBeInTheDocument();
    expect(group.getByText('1 retired')).toBeInTheDocument();
  });

  it('counts builds per variant row', async () => {
    // BR-01 ships Storm Falcon in White, BR-12 in Blue.
    const white = [
      makeInstance({ itemId: 'cowl:storm-falcon' }),
      makeInstance({ itemId: 'cowl:storm-falcon' }),
    ];
    const blue = makeInstance({ itemId: 'cowl:storm-falcon', variantProductCode: 'BR-12' });
    const built = makeBuild({ status: 'built', parts: [claim('cowl', white[0])] });
    render(
      <MemoryRouter>
        <InventoryItems
          inventory={makeInventory({ instances: [...white, blue] })}
          claims={claims([built])}
        />
      </MemoryRouter>,
    );

    const cowls = within(screen.getByRole('region', { name: 'Cowls' }));
    await userEvent.click(cowls.getByText('Storm Falcon'));
    const rows = within(cowls.getByRole('list', { name: 'Storm Falcon variants' })).getAllByRole(
      'group',
    );
    expect(rows.map((row) => row.querySelector('summary')?.textContent)).toEqual([
      'Blue1 active',
      'White2 active1 in builds1 free',
    ]);
  });

  it('shows only the active count for an item with nothing in builds', () => {
    const held = makeInstance({ itemId: 'chassis:alpha' });
    const built = makeBuild({ status: 'built', parts: [claim('chassis', held)] });
    const inventory = makeInventory({
      instances: [held, makeInstance({ itemId: 'tire:h36' }), makeInstance({ itemId: 'tire:h36' })],
    });
    render(
      <MemoryRouter>
        <InventoryItems inventory={inventory} claims={claims([built])} />
      </MemoryRouter>,
    );

    const tires = within(screen.getByRole('region', { name: 'Tires' }));
    expect(tires.getByText('2 active')).toBeInTheDocument();
    expect(tires.queryByText(/in builds/)).toBeNull();
    expect(tires.queryByText(/free/)).toBeNull();
  });
});

describe('InventoryItems with in-use marks', () => {
  const charger = (overrides: Parameters<typeof makeInstance>[0] = {}) =>
    makeInstance({ itemId: 'charger:ride-charger', ...overrides });

  it('shows in-use and free counts for an item with marked instances', () => {
    const inventory = makeInventory({
      instances: [
        charger({ inUse: true }),
        charger({ inUse: true }),
        charger(),
        charger(),
        charger({ variantProductCode: 'BR-02' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    const chargers = within(screen.getByRole('region', { name: 'Chargers' }));
    expect(chargers.getByText('5 active')).toBeInTheDocument();
    expect(chargers.getByText('2 in use')).toBeInTheDocument();
    expect(chargers.getByText('3 free')).toBeInTheDocument();
  });

  it('shows only the active count when nothing is marked', () => {
    render(<InventoryItems inventory={makeInventory({ instances: [charger(), charger()] })} />);
    const chargers = within(screen.getByRole('region', { name: 'Chargers' }));
    expect(chargers.getByText('2 active')).toBeInTheDocument();
    expect(chargers.queryByText(/^\d+ in use$/)).toBeNull();
    expect(chargers.queryByText(/^\d+ free$/)).toBeNull();
  });

  it('counts marks per variant row', async () => {
    const inventory = makeInventory({
      instances: [
        charger({ inUse: true }),
        charger({ variantProductCode: 'BR-02' }),
        charger({ variantProductCode: 'BR-12' }),
      ],
    });
    render(<InventoryItems inventory={inventory} />);

    const chargers = within(screen.getByRole('region', { name: 'Chargers' }));
    await userEvent.click(chargers.getByText('Ride Charger'));
    const rows = within(chargers.getByRole('list', { name: 'Ride Charger variants' })).getAllByRole(
      'group',
    );
    expect(rows.map((row) => row.querySelector('summary')?.textContent)).toEqual([
      'Blue · with Joint Lever1 active',
      'Grey2 active1 in use1 free',
    ]);
  });

  it('routes the mark action to the inventory actions', async () => {
    const inventory = makeInventory(
      { instances: [charger({ id: 'a' }), charger({ id: 'b', inUse: true })] },
      (fn) => vi.fn(fn) as typeof fn,
    );
    render(<InventoryItems inventory={inventory} />);
    await userEvent.click(screen.getByText('Ride Charger'));

    await userEvent.click(screen.getByRole('button', { name: 'Mark in use' }));
    expect(inventory.actions.setInstanceInUse).toHaveBeenCalledWith('a', true);
    await userEvent.click(screen.getByRole('button', { name: 'Mark free' }));
    expect(inventory.actions.setInstanceInUse).toHaveBeenCalledWith('b', false);
  });

  it('retires a marked charger through the status action', async () => {
    const inventory = makeInventory(
      { instances: [charger({ id: 'a', inUse: true })] },
      (fn) => vi.fn(fn) as typeof fn,
    );
    render(<InventoryItems inventory={inventory} />);
    await userEvent.click(screen.getByText('Ride Charger'));

    await userEvent.click(screen.getByRole('button', { name: 'Retire' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm retire' }));
    expect(inventory.actions.setInstanceStatus).toHaveBeenCalledWith('a', 'retired', undefined);
  });

  it('shows a retired charger with no mark, and a reactivated one as free', async () => {
    const inventory = makeInventory({
      instances: [charger({ id: 'r', status: 'retired' }), charger({ id: 'a' })],
    });
    render(<InventoryItems inventory={inventory} />);
    await userEvent.click(screen.getByText('Ride Charger'));

    const rows = within(screen.getByRole('list', { name: 'Ride Charger instances' })).getAllByRole(
      'listitem',
    );
    expect(rows[0]).toHaveTextContent('Retired');
    expect(rows[0]).not.toHaveTextContent('In use');
    expect(within(rows[0]).queryByRole('button', { name: /Mark/ })).toBeNull();
    expect(rows[1]).not.toHaveTextContent('In use');
    expect(within(rows[1]).getByRole('button', { name: 'Mark in use' })).toBeInTheDocument();
  });
});
