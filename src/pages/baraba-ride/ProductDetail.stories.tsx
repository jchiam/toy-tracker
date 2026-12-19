import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { ProductDetail } from './ProductDetail';
import {
  PRODUCTS,
  productAssortments,
  resolveProductAccessories,
  resolveProductParts,
} from '@/lib/br/catalog';
import './BrPage.css';

const product = (code: string) => PRODUCTS.find((p) => p.code === code)!;

const meta: Meta<typeof ProductDetail> = {
  title: 'Baraba Ride/ProductDetail',
  component: ProductDetail,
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
};

export default meta;
type Story = StoryObj<typeof ProductDetail>;

export const StarterSet: Story = {
  args: { product: product('BR-01'), parts: resolveProductParts('BR-01') },
};

export const BoosterSet: Story = {
  args: { product: product('BR-07'), parts: resolveProductParts('BR-07') },
};

export const Tool: Story = {
  args: { product: product('BR-10'), parts: resolveProductParts('BR-10') },
};

export const Unmapped: Story = {
  args: { product: product('BR-01'), parts: null },
};

export const NoManual: Story = {
  args: { product: { ...product('BR-01'), manualUrl: undefined }, parts: null },
};

/** A starter set whose page prints only a body label and which has no mapping yet. */
export const ContentsNotPublished: Story = {
  args: { product: product('BR-11'), parts: null },
};

/** A DX set with unpublished printed contents: the box is read from its mapping, with remarks. */
export const DxSetFromMapping: Story = {
  args: {
    product: product('BR-12'),
    parts: resolveProductParts('BR-12'),
    accessories: resolveProductAccessories('BR-12'),
  },
};

/** BR-14: a blind booster pack, listing the six sets a pack can hold. */
export const BoosterPackSets: Story = {
  args: {
    product: product('BR-14'),
    parts: resolveProductParts('BR-14'),
    assortments: productAssortments('BR-14'),
  },
};
