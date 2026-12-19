import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import { InventoryPurchases } from './InventoryPurchases';
import type { Instance, PackOpening } from '@/lib/br/inventory-types';
import { makeInstance, makeInventory, makePackOpening, makePurchase } from '@/test/br-inventory';
import './BrPage.css';

const meta: Meta<typeof InventoryPurchases> = {
  title: 'Baraba Ride/InventoryPurchases',
  component: InventoryPurchases,
  decorators: [
    (Story) => (
      <main className="main-content">
        <Story />
      </main>
    ),
  ],
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof InventoryPurchases>;

export const Populated: Story = {
  args: {
    inventory: makeInventory({
      purchases: [
        makePurchase({
          id: 'p1',
          productCode: 'BR-01',
          acquiredAt: '2026-09-19',
          note: 'Launch day',
        }),
        makePurchase({ id: 'p2', productCode: 'BR-10', acquiredAt: '2026-09-26' }),
      ],
      instances: [
        makeInstance({ itemId: 'cowl:storm-falcon', purchaseId: 'p1' }),
        makeInstance({ itemId: 'bumper:dual-blade', purchaseId: 'p1' }),
        makeInstance({ itemId: 'tire:rw32', purchaseId: 'p1' }),
        makeInstance({ itemId: 'tire:rw32', purchaseId: 'p1', status: 'retired', note: 'cracked' }),
        makeInstance({ itemId: 'charger:ride-charger', purchaseId: 'p1' }),
        makeInstance({
          itemId: 'colosseum:fold-colosseum',
          purchaseId: 'p2',
          variantProductCode: 'BR-10',
        }),
      ],
    }),
  },
};

export const Empty: Story = {
  args: { inventory: makeInventory() },
};

export const PhoneWidth: Story = {
  ...Populated,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

/** BR-01 open: its instances hang off the purchase row. */
export const Expanded: Story = {
  ...Populated,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText('BR-01'));
  },
};

export const ExpandedPhoneWidth: Story = {
  ...Expanded,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

// A BR-14 carton: packs start sealed and are opened one at a time.
const carton = (quantity: number, sets: string[]) => {
  const purchase = makePurchase({
    id: 'c1',
    productCode: 'BR-14',
    quantity,
    acquiredAt: '2026-12-19',
    note: 'Carton',
  });
  const openings: PackOpening[] = sets.map((set, n) =>
    makePackOpening({ id: `o${n}`, purchaseId: 'c1', variantSource: `BR-14/${set}` }),
  );
  const tires: Record<string, string[]> = {
    '1': ['tire:p32', 'tire:p32', 'tire:p36', 'tire:p36'],
    '2': ['tire:lw32', 'tire:lw32', 'tire:rw32', 'tire:rw32'],
    '3': ['tire:h36', 'tire:h36', 'tire:h36', 'tire:h36'],
  };
  const instances: Instance[] = openings.flatMap((o, n) =>
    tires[sets[n]].map((itemId) =>
      makeInstance({
        itemId,
        purchaseId: 'c1',
        openingId: o.id,
        variantProductCode: o.variantSource,
      }),
    ),
  );
  return makeInventory({ purchases: [purchase], instances, openings });
};

const expandCarton: Story['play'] = async ({ canvasElement }) => {
  await userEvent.click(within(canvasElement).getByText('BR-14'));
};

/** A sealed carton: Open a pack is offered, nothing is in the inventory yet. */
export const BoosterPackSealed: Story = {
  args: { inventory: carton(12, []) },
  play: expandCarton,
};

/** Three packs opened: each opening is listed with its set and an Undo. */
export const BoosterPackPartlyOpened: Story = {
  args: { inventory: carton(12, ['3', '2', '1']) },
  play: expandCarton,
};

/** Every pack opened: no more opening is offered. */
export const BoosterPackFullyOpened: Story = {
  args: { inventory: carton(2, ['3', '1']) },
  play: expandCarton,
};

/** The open-pack dialog, listing the six sets. */
export const OpenPackDialogOpen: Story = {
  args: { inventory: carton(12, []) },
  play: async (context) => {
    await expandCarton(context);
    await userEvent.click(
      within(context.canvasElement).getByRole('button', { name: 'Open a pack' }),
    );
  },
};
