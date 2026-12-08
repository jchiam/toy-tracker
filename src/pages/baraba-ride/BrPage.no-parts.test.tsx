import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import type { Session } from '@supabase/supabase-js';
import { BrPage } from './BrPage';

// The Inventory and Builds segments load user data through these hooks. Mocking
// them keeps the Supabase client, which throws without an env URL, out of the import graph.
vi.mock('@/hooks/useBrInventory', () => ({ useBrInventory: vi.fn() }));
vi.mock('@/hooks/useBrBuilds', () => ({ useBrBuilds: vi.fn() }));

// A catalog with no parts: the parts view has no slot to default to.
vi.mock('@/lib/br/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/br/catalog')>()),
  PARTS: [],
}));

const mockSession = {
  user: { id: 'test-user-123', email: 'test@example.com' },
} as unknown as Session;

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

afterEach(cleanup);

describe('BrPage with no parts', () => {
  it.each(['/baraba-ride/catalog/parts', '/baraba-ride/catalog/parts/cowl'])(
    'sends %s to the product list instead of looping',
    (path) => {
      render(
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route
              path="/baraba-ride/*"
              element={<BrPage session={mockSession} isAuthLoading={false} onSignIn={vi.fn()} />}
            />
          </Routes>
          <LocationProbe />
        </MemoryRouter>,
      );
      expect(screen.getByTestId('location').textContent).toBe('/baraba-ride/catalog');
      expect(screen.getByRole('region', { name: 'Products' })).toBeInTheDocument();
    },
  );
});
