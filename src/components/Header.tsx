import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, LayoutDashboard, LogOut, MapPin, Menu, Package, ShoppingCart, User, X } from 'lucide-react';
import { useShopStore } from '../store';
import { useAuthStore } from '../auth-store';
import { SHOP_MEGA } from '../nav-data';
import { isShopSite, SPLIT_LIVE, SHOP_HOME, siteHref } from '../site';

/** Which bar to show (see site.ts): the shop's, the company site's, or the
 *  combined one the company address keeps until the shop address is live. */
const SITE: 'shop' | 'company' | 'both' = isShopSite ? 'shop' : SPLIT_LIVE ? 'company' : 'both';

const COMPANY_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Investor Relations', to: '/investor' },
  { label: 'Careers', to: '/careers' },
  { label: 'Contact Us', to: '/contact' },
];

/** The shop bar names its categories while they fit (four); past that the
 *  category bar under the shop's search lists them all. */
const SHOP_CATEGORY_LINKS = SHOP_MEGA.length <= 4 ? SHOP_MEGA.map((c) => ({ label: c.label, to: c.href })) : [];

const NAV_ITEMS: { label: string; to: string }[] =
  SITE === 'shop'
    ? [{ label: 'Home', to: '/' }, ...SHOP_CATEGORY_LINKS, { label: 'Contact Us', to: '/contact' }]
    : SITE === 'company'
      ? [{ label: 'Home', to: '/' }, ...COMPANY_LINKS]
      : [{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, ...COMPANY_LINKS];

/** A link that may lead to the other site: a plain link there, an in-app
 *  link here. */
function NavTo({ to, className, onClick, children }: { to: string; className?: string; onClick?: () => void; children: React.ReactNode }) {
  const href = siteHref(to);
  return /^https?:/.test(href) ? (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  ) : (
    <Link to={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

/* One plain stripe rather than a floating pill: the items sit as bare text on
   the white bar, each with a rule that grows from the left on hover. Written
   once here because every item in the row wears it, including the two that
   open menus — a dropdown trigger should not look different from a link that
   simply goes somewhere. Mirrored on focus-visible so keyboard users see the
   same thing a pointer does. */
const NAV_LINK =
  'relative text-sm font-medium text-[#1a1a1a] outline-none transition-colors hover:text-black focus-visible:text-black ' +
  'after:absolute after:-bottom-1.5 after:left-0 after:h-[2px] after:w-full after:origin-left after:scale-x-0 ' +
  'after:bg-[#3D4FE0] after:transition-transform after:duration-300 after:ease-out ' +
  'hover:after:scale-x-100 focus-visible:after:scale-x-100';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const { cartCount, wishlist } = useShopStore();
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    setAccountMenuOpen(false);
    navigate('/');
  }

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <nav
        className="relative top-0 left-0 right-0 z-30 flex items-center justify-end gap-3 border-b border-black/10 bg-white px-4 py-4 sm:px-6 sm:py-5 md:px-10"
      >
        <Link to="/" className="mr-auto flex items-center shrink-0 gap-2.5">
          <img src="/logica-logo-shine.png" alt="Logica Infoway" className="h-11 w-auto object-contain sm:h-12 md:h-14" />
          {SITE === 'shop' && (
            <span className="rounded-full bg-black px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white">Shop</span>
          )}
        </Link>

        {/* The links sit in the true centre of the bar from xl up, with the
            logo on the left and the cart / account group on the right. Below
            xl there is not room to centre them clear of that group, so they
            sit just before it instead. Each is a plain link, no dropdown: the
            shop's sub-categories sit under its search bar, and About and
            Investor Relations keep their sections as tabs on the page. The
            company site has only the Shop online button on the right, so its
            links fit in the centre from lg up: on a laptop screen, or a wider
            one zoomed in, they would otherwise bunch up against the button. */}
        <div
          className={`mr-4 hidden items-center gap-7 lg:flex xl:absolute xl:left-1/2 xl:mr-0 xl:-translate-x-1/2 xl:gap-9 ${
            SITE === 'company' ? 'lg:absolute lg:left-1/2 lg:mr-0 lg:-translate-x-1/2' : ''
          }`}
        >
          {NAV_ITEMS.map((item) => (
            <NavTo key={item.to} to={item.to} className={`${NAV_LINK} whitespace-nowrap`}>
              {item.label}
            </NavTo>
          ))}
        </div>

        {/* The company site sells nothing itself: one button to the shop
            stands where the cart and account sit on the shop. */}
        {SITE === 'company' && (
          <a
            href={SHOP_HOME}
            className="hidden rounded-full bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a1a1a] lg:inline-flex"
          >
            Shop online
          </a>
        )}

        {/* No pill around these either — the whole bar is meant to read as one
            flat stripe, so the icons hover on their own rather than sitting in
            a tray. */}
        {SITE !== 'company' && (
        <div className="flex items-center gap-1 text-[#1a1a1a] sm:gap-2">
          <Link
            to="/wishlist"
            className="flex relative items-center justify-center w-9 h-9 rounded-full transition-colors hover:bg-black/5 hover:text-black"
            aria-label="Wishlist"
          >
            <Heart className="w-[18px] h-[18px]" />
            {wishlist.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-white text-[9px] flex items-center justify-center" style={{ backgroundColor: '#000000' }}>
                {wishlist.length}
              </span>
            )}
          </Link>
          <Link
            to="/cart"
            className="flex relative items-center justify-center w-9 h-9 rounded-full transition-colors hover:bg-black/5 hover:text-black"
            aria-label="Cart"
          >
            <ShoppingCart className="w-[18px] h-[18px]" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-white text-[9px] flex items-center justify-center" style={{ backgroundColor: '#000000' }}>
                {cartCount}
              </span>
            )}
          </Link>
        </div>
        )}

        {/* Auth: login/sign up links, or account dropdown once signed in */}
        {SITE === 'company' ? null : user ? (
          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((v) => !v)}
              className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white shadow-sm transition-transform hover:scale-105 ${
                accountMenuOpen ? 'ring-2 ring-black ring-offset-2' : ''
              }`}
              style={{ background: 'linear-gradient(135deg, #3D4FE0 0%, #000000 100%)' }}
              aria-label="Account menu"
              aria-expanded={accountMenuOpen}
            >
              {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
            </button>
            {accountMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setAccountMenuOpen(false)} />
                <div className="animate-fade-up absolute right-0 top-full z-40 mt-3 w-64 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)]">
                  <div className="flex items-center gap-3 bg-[#ECEDEC] px-4 py-4">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white"
                      style={{ background: 'linear-gradient(135deg, #3D4FE0 0%, #000000 100%)' }}
                    >
                      {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-black">{user.name || 'My Account'}</p>
                      {user.email && <p className="truncate text-xs text-[#6b6b6b]">{user.email}</p>}
                    </div>
                  </div>
                  <div className="p-2">
                    <Link
                      to="/profile"
                      onClick={() => setAccountMenuOpen(false)}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-black transition-colors hover:bg-[#ECEDEC]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECEDEC] text-black transition-colors group-hover:bg-white">
                        <User className="h-4 w-4" />
                      </span>
                      My profile
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setAccountMenuOpen(false)}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-black transition-colors hover:bg-[#ECEDEC]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECEDEC] text-black transition-colors group-hover:bg-white">
                        <Package className="h-4 w-4" />
                      </span>
                      Orders
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setAccountMenuOpen(false)}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-black transition-colors hover:bg-[#ECEDEC]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECEDEC] text-black transition-colors group-hover:bg-white">
                        <Heart className="h-4 w-4" />
                      </span>
                      Wishlist
                    </Link>
                    <Link
                      to="/addresses"
                      onClick={() => setAccountMenuOpen(false)}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-black transition-colors hover:bg-[#ECEDEC]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECEDEC] text-black transition-colors group-hover:bg-white">
                        <MapPin className="h-4 w-4" />
                      </span>
                      Saved addresses
                    </Link>
                    {/* Admins only — the separate admin panel. */}
                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-black transition-colors hover:bg-[#ECEDEC]"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECEDEC] text-black transition-colors group-hover:bg-white">
                          <LayoutDashboard className="h-4 w-4" />
                        </span>
                        Admin panel
                      </Link>
                    )}
                    <div className="my-1.5 h-px bg-black/10" />
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 transition-colors group-hover:bg-white">
                        <LogOut className="h-4 w-4" />
                      </span>
                      Logout
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-4">
            {/* Login reads as another item in the row; Sign Up keeps a solid
                fill, since it is the one thing here asking to be pressed. */}
            <Link to="/login" className={NAV_LINK}>
              Login
            </Link>
            <Link
              to="/signup"
              className="rounded-full bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a1a1a]"
            >
              Sign Up
            </Link>
          </div>
        )}

        <div className="flex items-center gap-3 sm:gap-5 text-[#000000]">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="lg:hidden relative flex items-center justify-center w-10 h-10 rounded-full text-[#1a1a1a] transition-colors duration-300 hover:bg-black/5 hover:text-black"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <Menu className={`w-5 h-5 absolute transition-all duration-300 ${menuOpen ? 'opacity-0 rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'}`} />
            <X className={`w-5 h-5 absolute transition-all duration-300 ${menuOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-50'}`} />
          </button>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      <div
        className={`lg:hidden fixed inset-0 z-20 transition-opacity duration-300 ${menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setMenuOpen(false)}
      >
        <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" />
      </div>

      {/* Mobile menu drawer */}
      <div
        className={`lg:hidden fixed top-0 right-0 bottom-0 z-20 w-[85%] max-w-sm bg-white/95 backdrop-blur-xl shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex flex-col h-full pt-24 px-6 pb-8 overflow-y-auto">
          {(SITE === 'shop' ? [{ label: 'Home', to: '/' }, ...SHOP_MEGA.map((c) => ({ label: c.label, to: c.href })), { label: 'Contact Us', to: '/contact' }] : NAV_ITEMS).map((item) =>
            /* On the combined site Shop opens out into its categories. */
            SITE === 'both' && item.to === '/shop' ? (
              <div key={item.to} className="flex flex-col">
                <button
                  onClick={() => setMobileSection((s) => (s === 'shop' ? null : 'shop'))}
                  className="flex items-center justify-between text-lg font-semibold text-[#000000] py-3 border-b border-[#000000]/10"
                >
                  Shop
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${mobileSection === 'shop' ? 'rotate-180' : ''}`} />
                </button>
                {mobileSection === 'shop' && (
                  <div className="py-2 pl-3 space-y-2">
                    {SHOP_MEGA.map((cat) => (
                      <Link key={cat.href} to={cat.href} onClick={() => setMenuOpen(false)} className="block text-sm text-[#6b6b6b] py-1">
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavTo key={item.to} to={item.to} onClick={() => setMenuOpen(false)} className="block text-lg font-semibold text-[#000000] py-3 border-b border-[#000000]/10">
                {item.label}
              </NavTo>
            ),
          )}

          {SITE === 'company' && (
            <a href={SHOP_HOME} className="mt-6 w-full rounded-full bg-[#000000] py-3 text-center text-sm font-semibold text-white">
              Shop online
            </a>
          )}

          {SITE !== 'company' && (
          <>
          <div className="mt-6 flex flex-col gap-4">
            <Link to="/wishlist" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 text-sm font-medium text-[#000000]">
              <Heart className="w-4 h-4" />
              Wishlist {wishlist.length > 0 && `(${wishlist.length})`}
            </Link>
          </div>

          <div className="mt-6 border-t border-[#000000]/10 pt-6">
            {user ? (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-[#6b6b6b]">
                  Signed in as <span className="font-semibold text-[#000000]">{user.name || user.email}</span>
                </p>
                <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 text-sm font-medium text-[#000000]">
                  <User className="w-4 h-4" />
                  Profile
                </Link>
                <Link to="/orders" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 text-sm font-medium text-[#000000]">
                  <Package className="w-4 h-4" />
                  Orders
                </Link>
                <Link to="/addresses" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 text-sm font-medium text-[#000000]">
                  <MapPin className="w-4 h-4" />
                  Saved addresses
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleSignOut();
                  }}
                  className="flex items-center gap-2 text-sm font-medium text-red-600"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="w-full rounded-full border-2 border-[#000000] py-3 text-center text-sm font-semibold text-[#000000]"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="w-full rounded-full bg-[#000000] py-3 text-center text-sm font-semibold text-white"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
          </>
          )}
        </div>
      </div>
    </>
  );
}
