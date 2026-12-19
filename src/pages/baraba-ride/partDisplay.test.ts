import { describe, it, expect } from 'vitest';
import { describePart, instanceChoiceLabel, instanceSourceLabel } from './partDisplay';
import { makeInstance } from '@/test/br-inventory';

describe('partDisplay', () => {
  it('labels a variant from a booster pack set with its colour and set source', () => {
    expect(describePart('tire:h36', 'BR-14/6')).toMatchObject({
      name: 'H36',
      variantLabel: 'Pink · BR-14/6',
    });
    expect(describePart('tire:h36', 'BR-07').variantLabel).toBe('Silver · BR-07');
    expect(describePart('tire:h36', null).variantLabel).toBe('Any variant');
  });

  it('names an instance’s source product, and set when it came from a pack', () => {
    const fromPack = makeInstance({ itemId: 'tire:h36', variantProductCode: 'BR-14/3' });
    expect(instanceSourceLabel(fromPack)).toBe('BR-14 Random Tire Collection Vol.1 · Set 3');
    expect(instanceChoiceLabel(fromPack)).toBe('H36, BR-14 Random Tire Collection Vol.1 · Set 3');
    expect(instanceSourceLabel(makeInstance({ variantProductCode: null }))).toBe('Unknown source');
  });
});
