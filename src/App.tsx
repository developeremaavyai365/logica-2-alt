import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { isShopSite, otherSiteUrl } from './site';
import { LayoutGroup } from 'framer-motion';
import { useLiveCatalogueVersion } from './live-catalogue';
import Home from './pages/Home';
import Shop from './pages/Shop';
import CategoryPage from './pages/CategoryPage';
import ProductPage from './pages/ProductPage';
import About from './pages/About';
import Contact from './pages/Contact';
import Careers from './pages/Careers';
import OpenRoles from './pages/careers/OpenRoles';
import Apply from './pages/careers/Apply';
import RoleDetail from './pages/careers/RoleDetail';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
// The investor pages pull in investor-data.ts (~70KB of document metadata for
// ~300 filings). Loading them lazily keeps that out of the main bundle, so a
// visitor to the homepage or shop no longer downloads the whole IR dataset.
// Every investor address renders the one investor page, which swaps its
// content in place under a shared hero.
const InvestorPage = lazy(() => import('./pages/investor/InvestorPage'));
// The admin panel (its own sign-in and pages) stays out of the bundle every
// visitor downloads.
const AdminHome = lazy(() => import('./pages/admin/AdminHome'));
const SapImport = lazy(() => import('./pages/admin/SapImport'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const AdminProductForm = lazy(() => import('./pages/admin/ProductForm'));
const AdminBulkUpload = lazy(() => import('./pages/admin/BulkUpload'));
const AdminTitleFormats = lazy(() => import('./pages/admin/TitleFormats'));
const AdminTools = lazy(() => import('./pages/admin/AdminTools'));
const AdminOffers = lazy(() => import('./pages/admin/Offers'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminOrderDetail = lazy(() => import('./pages/admin/AdminOrderDetail'));
const OrderPrint = lazy(() => import('./pages/admin/OrderPrint'));
import NotFound from './pages/NotFound';
import Auth from './pages/Auth';
import Profile from './pages/Profile';
import Orders from './pages/Orders';
import Addresses from './pages/Addresses';
import Security from './pages/Security';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import OrderDetails from './pages/OrderDetails';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import ScrollToTop from './components/ScrollToTop';

/** A page that lives on the other website (see site.ts) is sent there with
 *  the same path, so every link in the code works from either site. */
function SiteGate({ children }: { children: ReactNode }) {
  const { pathname, search, hash } = useLocation();
  const target = otherSiteUrl(pathname);
  useEffect(() => {
    if (target) window.location.replace(target + search + hash);
  }, [target, search, hash]);
  return target ? null : <>{children}</>;
}

/** On the shop site the shop is the home page, so "/shop" moves to "/",
 *  keeping any search or filter in the address. */
function ShopHomeAlias() {
  const { search } = useLocation();
  return <Navigate to={{ pathname: '/', search }} replace />;
}

function App() {
  // Re-render everything when fresh SAP prices and stock arrive.
  useLiveCatalogueVersion();
  return (
    <LayoutGroup>
      <ScrollToTop />
      <SiteGate>
      <Routes>
        <Route path="/" element={isShopSite ? <Shop /> : <Home />} />
        <Route path="/shop" element={isShopSite ? <ShopHomeAlias /> : <Shop />} />
        <Route path="/shop/:category" element={<CategoryPage />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/about" element={<About />} />
        <Route path="/about/board-of-directors-and-kmp" element={<About />} />
        <Route path="/about/composition-of-committees" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/careers/open-roles" element={<OpenRoles />} />
        <Route path="/careers/open-roles/:id" element={<RoleDetail />} />
        <Route path="/careers/apply" element={<Apply />} />
        <Route path="/about/media" element={<About />} />
        {/* Media is a tab of About now; keep old links working. */}
        <Route path="/media" element={<Navigate to="/about/media" replace />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/addresses" element={<Addresses />} />
        <Route path="/security" element={<Security />} />
        <Route path="/orders/:orderNumber" element={<OrderDetails />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/checkout/pay/:orderNumber" element={<Payment />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminHome />
            </Suspense>
          }
        />
        <Route
          path="/admin/sap-import"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <SapImport />
            </Suspense>
          }
        />
        <Route
          path="/admin/products"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminProducts />
            </Suspense>
          }
        />
        <Route
          path="/admin/products/new"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminProductForm />
            </Suspense>
          }
        />
        <Route
          path="/admin/tools"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminTools />
            </Suspense>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminOrders />
            </Suspense>
          }
        />
        <Route
          path="/admin/orders/:orderNumber"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminOrderDetail />
            </Suspense>
          }
        />
        <Route
          path="/admin/orders/:orderNumber/print/:doc"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <OrderPrint />
            </Suspense>
          }
        />
        <Route
          path="/admin/offers"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminOffers />
            </Suspense>
          }
        />
        <Route
          path="/admin/title-formats"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminTitleFormats />
            </Suspense>
          }
        />
        <Route
          path="/admin/products/bulk"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminBulkUpload />
            </Suspense>
          }
        />
        <Route
          path="/admin/products/:slug"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
              <AdminProductForm />
            </Suspense>
          }
        />
        <Route path="/login" element={<Auth mode="signin" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        {['/investor', '/investor/:slug', '/advertisement', '/basis-of-allotment', '/authorized-person', '/grievance-redressal'].map(
          (path) => (
            <Route
              key={path}
              path={path}
              element={
                <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
                  <InvestorPage />
                </Suspense>
              }
            />
          ),
        )}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </SiteGate>
    </LayoutGroup>
  );
}

export default App;
