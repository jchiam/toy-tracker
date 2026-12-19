import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InventoryPurchases } from './InventoryPurchases';
import { MemoryRouter } from 'react-router';
import { claims } from '@/lib/br/builds';
import { claim, makeBuild } from '@/test/br-builds';
import { makeInstance, makeInventory, makePackOpening, makePurchase } from '@/test/br-inventory';

afterEach(cleanup);

const spy = <F extends (...args: never[]) => Promise<void>>(fn: F) => vi.fn(fn) as typeof fn;

describe('InventoryPurchases', () => {
  it('lists purchases newest acquisition first with code, name, date, note and item count', () => {
    const inventory = makeInventory({
      purchases: [
        makePurchase({ id: 'p1', productCode: 'BR-01', acquiredAt: '2026-09-19', note: 'launch' }),
        makePurchase({ id: 'p2', productCode: 'BR-03', acquiredAt: '2026-10-02' }),
      ],
      instances: [
        makeInstance({ purchaseId: 'p1', itemId: 'cowl:storm-falcon' }),
        makeInstance({ purchaseId: 'p1', itemId: 'tire:rw32' }),
        makeInstance({ purchaseId: 'p2', itemId: 'cowl:fury-lizard' }),
        makeInstance({ purchaseId: null, itemId: 'tire:rw32' }),
      ],
    });
    render(<InventoryPurchases inventory={inventory} />);

    const rows = Array.from(
      screen
        .getByRole('list', { name: 'Purchases' })
        .querySelectorAll(':scope > li > details > summary'),
    );
    expect(rows[0]).toHaveTextContent('BR-03');
    expect(rows[0]).toHaveTextContent('Oct 2, 2026');
    expect(rows[0]).toHaveTextContent('1 item');
    expect(rows[1]).toHaveTextContent('BR-01');
    expect(rows[1]).toHaveTextContent('Storm Falcon');
    expect(rows[1]).toHaveTextContent('Sep 19, 2026');
    expect(rows[1]).toHaveTextContent('2 items');
    expect(rows[1]).toHaveTextContent('launch');
  });

  it('expands a purchase to its linked instances only', async () => {
    const inventory = makeInventory({
      purchases: [makePurchase({ id: 'p1', productCode: 'BR-01' })],
      instances: [
        makeInstance({ purchaseId: 'p1', itemId: 'cowl:storm-falcon', status: 'retired' }),
        makeInstance({ purchaseId: null, itemId: 'tire:rw32' }),
      ],
    });
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    const list = within(screen.getByRole('list', { name: 'BR-01 items' }));
    const items = list.getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Retired');
  });

  it('shows a marked charger as in use and routes the mark action', async () => {
    const inventory = makeInventory(
      {
        purchases: [makePurchase({ id: 'p1', productCode: 'BR-01' })],
        instances: [
          makeInstance({ id: 'c', purchaseId: 'p1', itemId: 'charger:ride-charger', inUse: true }),
          makeInstance({ id: 't', purchaseId: 'p1', itemId: 'tire:rw32' }),
        ],
      },
      spy,
    );
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    const items = within(screen.getByRole('list', { name: 'BR-01 items' })).getAllByRole(
      'listitem',
    );
    const charger = items.find((item) => item.textContent?.includes('In use'))!;
    expect(items.filter((item) => item.textContent?.includes('In use'))).toHaveLength(1);
    await userEvent.click(within(charger).getByRole('button', { name: 'Mark free' }));
    expect(inventory.actions.setInstanceInUse).toHaveBeenCalledWith('c', false);
  });

  it('still deletes a purchase containing an instance marked in use', async () => {
    const inventory = makeInventory(
      {
        purchases: [makePurchase({ id: 'p1', productCode: 'BR-01' })],
        instances: [
          makeInstance({ purchaseId: 'p1', itemId: 'charger:ride-charger', inUse: true }),
          makeInstance({ purchaseId: 'p1', itemId: 'tire:rw32' }),
        ],
      },
      spy,
    );
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete purchase' }));
    const group = screen.getByRole('group', { name: 'Delete this purchase' });
    expect(group).toHaveTextContent('Delete this purchase and its 2 items?');
    await userEvent.click(within(group).getByRole('button', { name: 'Confirm delete' }));
    expect(inventory.actions.deletePurchase).toHaveBeenCalledWith('p1');
  });

  it('deletes a purchase only after confirming the number of items removed', async () => {
    const inventory = makeInventory(
      {
        purchases: [makePurchase({ id: 'p1', productCode: 'BR-01' })],
        instances: [
          makeInstance({ purchaseId: 'p1' }),
          makeInstance({ purchaseId: 'p1' }),
          makeInstance({ purchaseId: 'p1' }),
        ],
      },
      spy,
    );
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete purchase' }));
    expect(inventory.actions.deletePurchase).not.toHaveBeenCalled();

    const group = screen.getByRole('group', { name: 'Delete this purchase' });
    expect(group).toHaveTextContent('Delete this purchase and its 3 items? This cannot be undone.');
    await userEvent.click(within(group).getByRole('button', { name: 'Confirm delete' }));
    expect(inventory.actions.deletePurchase).toHaveBeenCalledWith('p1');
  });

  it('keeps the confirmation open when the delete fails', async () => {
    const inventory = makeInventory(
      { purchases: [makePurchase({ id: 'p1' })], instances: [makeInstance({ purchaseId: 'p1' })] },
      spy,
    );
    vi.mocked(inventory.actions.deletePurchase).mockRejectedValueOnce(new Error('nope'));
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete purchase' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(screen.getByRole('group', { name: 'Delete this purchase' })).toBeInTheDocument();
  });

  it('retires and deletes a linked instance from the purchase view', async () => {
    const inventory = makeInventory(
      {
        purchases: [makePurchase({ id: 'p1' })],
        instances: [
          makeInstance({ id: 'a', purchaseId: 'p1' }),
          makeInstance({ id: 'b', purchaseId: 'p1', status: 'retired' }),
        ],
      },
      spy,
    );
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    await userEvent.click(screen.getByRole('button', { name: 'Retire' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm retire' }));
    expect(inventory.actions.setInstanceStatus).toHaveBeenCalledWith('a', 'retired', undefined);
    await userEvent.click(screen.getByRole('button', { name: 'Reactivate' }));
    expect(inventory.actions.setInstanceStatus).toHaveBeenCalledWith('b', 'active');
    await userEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(inventory.actions.deleteInstance).toHaveBeenCalledWith('a');
  });

  it('cancels a purchase delete', async () => {
    const inventory = makeInventory(
      { purchases: [makePurchase({ id: 'p1' })], instances: [makeInstance({ purchaseId: 'p1' })] },
      spy,
    );
    render(<InventoryPurchases inventory={inventory} />);
    await userEvent.click(screen.getByText('Storm Falcon'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete purchase' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('group', { name: 'Delete this purchase' })).toBeNull();
    expect(inventory.actions.deletePurchase).not.toHaveBeenCalled();
  });

  it('shows empty, loading and error states', () => {
    const { unmount } = render(<InventoryPurchases inventory={makeInventory()} />);
    expect(screen.getByText('No purchases recorded yet.')).toBeInTheDocument();
    unmount();

    render(<InventoryPurchases inventory={makeInventory({ loading: true })} />);
    expect(screen.getByText('Loading inventory...')).toBeInTheDocument();
    expect(screen.queryByText('No purchases recorded yet.')).toBeNull();
    cleanup();

    render(
      <InventoryPurchases inventory={makeInventory({ error: 'Could not load purchases: x' })} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load purchases: x');
    expect(screen.queryByText('No purchases recorded yet.')).toBeNull();
  });

  it('opens the record purchase dialog', async () => {
    render(<InventoryPurchases inventory={makeInventory()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Record purchase' }));
    expect(screen.getByRole('dialog', { name: 'Record a purchase' })).toBeInTheDocument();
  });
});

describe('InventoryPurchases with build claims', () => {
  it('refuses to delete a purchase whose items are in builds, naming every build', async () => {
    const cowl = makeInstance({ id: 'cowl', purchaseId: 'p1', itemId: 'cowl:storm-falcon' });
    const chassis = makeInstance({ id: 'chassis', purchaseId: 'p1', itemId: 'chassis:alpha' });
    const inventory = makeInventory(
      {
        purchases: [makePurchase({ id: 'p1', productCode: 'BR-01' })],
        instances: [cowl, chassis, makeInstance({ purchaseId: 'p1', itemId: 'tire:rw32' })],
      },
      spy,
    );
    const held = claims([
      makeBuild({ name: 'Red Dash', status: 'built', parts: [claim('cowl', cowl)] }),
      makeBuild({ name: 'Blue Spin', status: 'built', parts: [claim('chassis', chassis)] }),
    ]);
    render(
      <MemoryRouter>
        <InventoryPurchases inventory={inventory} claims={held} />
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByText('BR-01'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete purchase' }));
    const message = within(screen.getByRole('group', { name: 'Purchase cannot be deleted' }));
    expect(message.getByText(/in use by “Red Dash”, “Blue Spin”/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm delete' })).toBeNull();
    expect(inventory.actions.deletePurchase).not.toHaveBeenCalled();

    await userEvent.click(message.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'Delete purchase' })).toBeInTheDocument();
  });

  it('still deletes a purchase none of whose items is in a build', async () => {
    const elsewhere = makeInstance({ id: 'other', purchaseId: null, itemId: 'chassis:alpha' });
    const inventory = makeInventory(
      {
        purchases: [makePurchase({ id: 'p1', productCode: 'BR-01' })],
        instances: [
          elsewhere,
          makeInstance({ purchaseId: 'p1', itemId: 'cowl:storm-falcon' }),
          makeInstance({ purchaseId: 'p1', itemId: 'tire:rw32' }),
        ],
      },
      spy,
    );
    const held = claims([makeBuild({ status: 'built', parts: [claim('chassis', elsewhere)] })]);
    render(
      <MemoryRouter>
        <InventoryPurchases inventory={inventory} claims={held} />
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByText('BR-01'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete purchase' }));
    expect(screen.getByText(/Delete this purchase and its 2 items\?/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(inventory.actions.deletePurchase).toHaveBeenCalledWith('p1');
  });

  describe('booster packs', () => {
    const carton = makePurchase({ id: 'c1', productCode: 'BR-14', quantity: 12 });
    const green = makePackOpening({ id: 'o1', purchaseId: 'c1', variantSource: 'BR-14/3' });
    const h36 = ['a', 'b', 'c', 'd'].map((id) =>
      makeInstance({
        id,
        purchaseId: 'c1',
        openingId: 'o1',
        itemId: 'tire:h36',
        variantProductCode: 'BR-14/3',
      }),
    );

    it('shows packs, sealed and opened counts, and lists opened packs with their set', async () => {
      const inventory = makeInventory({ purchases: [carton], instances: h36, openings: [green] });
      render(<InventoryPurchases inventory={inventory} />);
      const summary = screen.getByText('Random Tire Collection Vol.1').closest('summary')!;
      expect(summary).toHaveTextContent('12 packs · 11 sealed · 1 opened');
      expect(summary).toHaveTextContent('4 items');

      await userEvent.click(summary);
      const opened = within(screen.getByRole('list', { name: 'Opened packs' }));
      expect(opened.getByRole('listitem')).toHaveTextContent('Set 3 · Green');
    });

    it('opens a pack as the chosen set', async () => {
      const inventory = makeInventory({ purchases: [carton] }, spy);
      render(<InventoryPurchases inventory={inventory} />);
      await userEvent.click(screen.getByText('BR-14'));
      await userEvent.click(screen.getByRole('button', { name: 'Open a pack' }));

      const dialog = within(screen.getByRole('dialog', { name: 'Open a pack of BR-14' }));
      expect(dialog.getAllByRole('radio')).toHaveLength(6);
      expect(dialog.getByText('P32 × 2, P36 × 2')).toBeInTheDocument();
      expect(dialog.getByRole('button', { name: 'Open pack' })).toBeDisabled();
      await userEvent.click(dialog.getByRole('radio', { name: /Set 5 · Yellow/ }));
      await userEvent.click(dialog.getByRole('button', { name: 'Open pack' }));

      expect(inventory.actions.openPack).toHaveBeenCalledWith(carton, '5');
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('keeps the dialog open with the message when opening fails', async () => {
      const inventory = makeInventory({ purchases: [carton] });
      inventory.actions.openPack = vi.fn(async () => {
        throw new Error('Could not open pack: purchase c1 has no sealed pack left');
      });
      render(<InventoryPurchases inventory={inventory} />);
      await userEvent.click(screen.getByText('BR-14'));
      await userEvent.click(screen.getByRole('button', { name: 'Open a pack' }));
      await userEvent.click(screen.getByRole('radio', { name: /Set 1 · Purple/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Open pack' }));
      expect(screen.getByRole('alert')).toHaveTextContent('has no sealed pack left');
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('offers no opening once every pack is opened', async () => {
      const single = makePurchase({ id: 'c2', productCode: 'BR-14', quantity: 1 });
      const inventory = makeInventory({
        purchases: [single],
        openings: [makePackOpening({ purchaseId: 'c2' })],
      });
      render(<InventoryPurchases inventory={inventory} />);
      await userEvent.click(screen.getByText('BR-14'));
      expect(screen.getByText(/1 pack · 0 sealed · 1 opened/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Open a pack' })).toBeNull();
    });

    it('undoes an opening after confirming', async () => {
      const inventory = makeInventory(
        { purchases: [carton], instances: h36, openings: [green] },
        spy,
      );
      render(<InventoryPurchases inventory={inventory} />);
      await userEvent.click(screen.getByText('BR-14'));
      await userEvent.click(screen.getByRole('button', { name: 'Undo opening Set 3 · Green' }));
      await userEvent.click(screen.getByRole('button', { name: 'Confirm undo' }));
      expect(inventory.actions.undoPackOpening).toHaveBeenCalledWith('o1');
    });

    it('refuses to undo an opening whose items are in a build, naming the build', async () => {
      const inventory = makeInventory(
        { purchases: [carton], instances: h36, openings: [green] },
        spy,
      );
      const held = claims([
        makeBuild({ name: 'Red Dash', status: 'built', parts: [claim('tire_fl', h36[0])] }),
      ]);
      render(
        <MemoryRouter>
          <InventoryPurchases inventory={inventory} claims={held} />
        </MemoryRouter>,
      );
      await userEvent.click(screen.getByText('BR-14'));
      await userEvent.click(screen.getByRole('button', { name: 'Undo opening Set 3 · Green' }));
      const message = within(screen.getByRole('group', { name: 'Opening cannot be undone' }));
      expect(message.getByText(/in use by “Red Dash”/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Confirm undo' })).toBeNull();
      expect(inventory.actions.undoPackOpening).not.toHaveBeenCalled();
    });
  });
});
