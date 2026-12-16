/**
 * Which of the two websites this page is.
 *
 * One build serves both addresses, and the address decides:
 *   - shop.logicainfoway.com → the shop: products, cart, account, checkout,
 *     and the admin panel. Its home page is the shop.
 *   - www.logicainfoway.com  → the company site: About, Investor Relations,
 *     Careers, Contact.
 *
 * A page that belongs to the other site is sent there with the same path
 * (see otherSiteUrl), so a link anywhere in the code keeps working whichever
 * site it is clicked on.
 *
 * SPLIT_LIVE stays false until shop.logicainfoway.com answers. Until then the
 * company address keeps working as one combined site, exactly as before, and
 * only the shop address behaves as the shop. Switching it on also needs the
 * shop redirects in vercel.json for the company address.
 */

const host = typeof location === 'undefined' ? '' : location.hostname;
const isLocal = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
const port = typeof location !== 'undefined' && location.port ? `:${location.port}` : '';
const protocol = typeof location === 'undefined' ? 'https:' : location.protocol;

export const isShopSite = host.startsWith('shop.');

export const SHOP_ORIGIN = isLocal ? `${protocol}//shop.localhost${port}` : 'https://shop.logicainfoway.com';
export const COMPANY_ORIGIN = isLocal ? `${protocol}//localhost${port}` : 'https://www.logicainfoway.com';

/** On this computer only, `localStorage['logica-site-split'] = 'on'` tries
 *  the switched-on company site before it goes live. */
const tryingSplit = isLocal && typeof localStorage !== 'undefined' && localStorage.getItem('logica-site-split') === 'on';

export const SPLIT_LIVE = false || tryingSplit;

/** Pages that live on the shop. */
const SHOP_PATHS =
  /^\/(shop|product|cart|wishlist|checkout|orders|profile|addresses|security|login|signup|forgot-password|reset-password|verify-email|admin)(\/|$)/;

/** Pages that live on the company site. */
const COMPANY_PATHS =
  /^\/(about|investor|careers|media|advertisement|basis-of-allotment|authorized-person|grievance-redressal)(\/|$)/;

/** The full address on the other site for a path that belongs there, or
 *  null when this site serves it. "/contact" and "/" are on both. */
export function otherSiteUrl(path: string): string | null {
  const pathname = path.split(/[?#]/)[0];
  if (isShopSite) return COMPANY_PATHS.test(pathname) ? COMPANY_ORIGIN + path : null;
  if (!SPLIT_LIVE || !SHOP_PATHS.test(pathname)) return null;
  // The shop's front page is its home, "/", not "/shop".
  return SHOP_ORIGIN + (pathname === '/shop' ? path.replace(/^\/shop/, '/') : path);
}

/** A link target for this site: the path itself, or the other site's full
 *  address when the page lives there. */
export function siteHref(path: string): string {
  return otherSiteUrl(path) ?? path;
}

/** Where the shop's front page is, from either site. */
export const SHOP_HOME = isShopSite ? '/' : SPLIT_LIVE ? `${SHOP_ORIGIN}/` : '/shop';
