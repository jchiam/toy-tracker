import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useMatch,
  useParams,
  useSearchParams,
} from 'react-router';
import type { GamePageProps } from '@/lib/games';
import { AuthGate } from '@/components/AuthGate';
import {
  PARTS,
  PRODUCTS,
  PRODUCT_PARTS,
  productAssortments,
  resolveProductAccessories,
  resolveProductParts,
  slotsWithParts,
} from '@/lib/br/catalog';
import { brRoutes } from '@/lib/br/routes';
import type { Slot } from '@/lib/br/types';
import { ProductCatalog } from './ProductCatalog';
import { ProductDetail } from './ProductDetail';
import { PartCatalog } from './PartCatalog';
import { InventorySegment } from './InventorySegment';
import { BuildsSegment } from './BuildsSegment';
import './BrPage.css';

/** Sends the game root to Catalog, honouring the earlier query-string links. */
function RootRedirect() {
  const [params] = useSearchParams();
  const productCode = params.get('product');
  if (productCode) return <Navigate to={brRoutes.product(productCode)} replace />;
  if (params.get('view') === 'parts') return <Navigate to={brRoutes.parts} replace />;
  return <Navigate to={brRoutes.catalog} replace />;
}

function ProductRoute() {
  const { code } = useParams();
  const product = PRODUCTS.find((p) => p.code === code);

  if (product) {
    return (
      <ProductDetail
        product={product}
        parts={resolveProductParts(product.code)}
        accessories={resolveProductAccessories(product.code)}
        assortments={productAssortments(product.code)}
      />
    );
  }
  return (
    <>
      <p className="br-empty">No product with code {code}.</p>
      <ProductCatalog products={PRODUCTS} />
    </>
  );
}

/** One slot of the parts view; the bare address, an unknown slot or an empty slot go to the first slot. */
function PartsRoute() {
  const slots = slotsWithParts(PARTS);
  // With no parts there is no slot to default to; leave for the product list.
  if (slots.length === 0) return <Navigate to={brRoutes.catalog} replace />;
  return (
    <Routes>
      <Route index element={<Navigate to={brRoutes.partSlot(slots[0])} replace />} />
      <Route path=":slot" element={<PartSlotRoute slots={slots} />} />
    </Routes>
  );
}

function PartSlotRoute({ slots }: { slots: Slot[] }) {
  const { slot } = useParams();
  const current = slots.find((s) => s === slot);
  if (!current) return <Navigate to={brRoutes.parts} replace />;
  return (
    <PartCatalog parts={PARTS} products={PRODUCTS} productParts={PRODUCT_PARTS} slot={current} />
  );
}

function CatalogSegment() {
  // Products stays current on a product's detail, so only Parts is matched, on any slot.
  const showParts = useMatch(`${brRoutes.parts}/*`) !== null;

  return (
    <>
      <nav className="br-tabs" aria-label="Catalog views">
        <Link to={brRoutes.catalog} aria-current={showParts ? undefined : 'page'}>
          Products
        </Link>
        <Link to={brRoutes.parts} aria-current={showParts ? 'page' : undefined}>
          Parts
        </Link>
      </nav>

      <Routes>
        <Route index element={<ProductCatalog products={PRODUCTS} />} />
        <Route path="products/:code" element={<ProductRoute />} />
        <Route path="parts/*" element={<PartsRoute />} />
        <Route path="*" element={<Navigate to={brRoutes.catalog} replace />} />
      </Routes>
    </>
  );
}

function BrShell({ userId }: { userId: string }) {
  return (
    <>
      <header className="br-header">
        <h1>Baraba Ride</h1>
        <nav className="br-segments" aria-label="Segments">
          <NavLink to={brRoutes.catalog}>Catalog</NavLink>
          <NavLink to={brRoutes.inventory}>Inventory</NavLink>
          <NavLink to={brRoutes.builds}>Builds</NavLink>
        </nav>
      </header>

      <Routes>
        <Route index element={<RootRedirect />} />
        <Route path="catalog/*" element={<CatalogSegment />} />
        <Route path="inventory/*" element={<InventorySegment userId={userId} />} />
        <Route path="builds/*" element={<BuildsSegment userId={userId} />} />
        <Route path="*" element={<Navigate to={brRoutes.catalog} replace />} />
      </Routes>

      <footer className="br-attribution">
        Product facts from the official Baraba Ride site. ©BANDAI. Unofficial fan project.
      </footer>
    </>
  );
}

export function BrPage({ session, isAuthLoading, onSignIn }: GamePageProps) {
  if (isAuthLoading) {
    return (
      <main className="main-content">
        <p>Checking authentication...</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="main-content">
        <AuthGate onSignIn={onSignIn} />
      </main>
    );
  }

  return (
    <main className="main-content">
      <BrShell userId={session.user.id} />
    </main>
  );
}
