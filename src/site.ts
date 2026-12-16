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
 * SPLIT_LIVE has been on since 16 Dec 2026: the company address sends every
 * shop page to shop.logicainfoway.com (vercel.json does the same before the
 * page loads). Turning it off makes the company address the combined site
 * again; remove the company-host shop redirects in vercel.json with it.
 */

const host = typeof location === 'undefined' ? '' : location.hostname;
const isLocal = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
const port = typeof location !== 'undefined' && location.port ? `:${location.port}` : '';
const protocol = typeof location === 'undefined' ? 'https:' : location.protocol;

export const isShopSite = host.startsWith('shop.');

export const SHOP_ORIGIN = isLocal ? `${protocol}//shop.localhost${port}` : 'https://shop.logicainfoway.com';
export const COMPANY_ORIGIN = isLocal ? `${protocol}//localhost${port}` : 'https://www.logicainfoway.com';

export const SPLIT_LIVE = true;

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
