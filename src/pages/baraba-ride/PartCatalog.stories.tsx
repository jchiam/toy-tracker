import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { PartCatalog } from './PartCatalog';
import { PARTS, PRODUCTS, PRODUCT_PARTS } from '@/lib/br/catalog';
import { SLOTS } from '@/lib/br/types';
import './BrPage.css';

const meta: Meta<typeof PartCatalog> = {
  title: 'Baraba Ride/PartCatalog',
  component: PartCatalog,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <main className="main-content">
          <Story />
        </main>
      </MemoryRouter>
    ),
  ],
  parameters: { layout: 'fullscreen' },
  argTypes: { slot: { control: 'inline-radio', options: SLOTS } },
  args: { parts: PARTS, products: PRODUCTS, productParts: PRODUCT_PARTS, slot: 'cowl' },
};

export default meta;
type Story = StoryObj<typeof PartCatalog>;

export const Cowls: Story = {};

export const Bumpers: Story = {
  args: { slot: 'bumper' },
};

export const Tires: Story = {
  args: { slot: 'tire' },
};

export const Chassis: Story = {
  args: { slot: 'chassis' },
};

export const UnknownSource: Story = {
  args: {
    slot: 'bumper',
    parts: [
      ...PARTS,
      { id: 'bumper:prototype', slot: 'bumper', nameEn: 'Prototype', nameJa: 'プロトタイプ' },
    ],
  },
};
