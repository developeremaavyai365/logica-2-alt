import {
  Laptop,
  Smartphone,
  Headphones,
  Monitor as MonitorIcon,
  Printer,
  HardDrive,
  MonitorSmartphone,
  ShieldCheck,
  Briefcase,
  Radio,
  Tablet,
  type LucideIcon,
} from 'lucide-react';
import { products as rawProducts, type Product } from './products-data';

export type Category = {
  slug: string;
  icon: LucideIcon;
  name: string;
  tagline: string;
  description: string;
};

/** Every category the shop can have, for the admin. The shop itself shows
 *  `categories`: only those with a live product. */
export const allCategories: Category[] = [
  { slug: 'laptops', icon: Laptop, name: 'Laptops', tagline: 'Ultrabooks, gaming rigs & pro machines', description: 'Business-grade portables and gaming powerhouses from every major brand — configured, imaged and warranty-backed.' },
  { slug: 'mobile-phones', icon: Smartphone, name: 'Mobile Phones', tagline: 'Flagships, mid-range & budget picks', description: 'The latest 5G smartphones from brands you trust, with genuine warranty and enterprise supply options.' },
  { slug: 'tablets', icon: Tablet, name: 'Tablets', tagline: 'Big screens that go anywhere', description: 'Android tablets and iPads for study, work and entertainment, with genuine brand warranty.' },
  { slug: 'accessories', icon: Headphones, name: 'Accessories', tagline: 'Everything around your setup', description: 'Keyboards, mice, wearables and webcams — complete your workspace with the right add-ons.' },
  { slug: 'desktops', icon: MonitorSmartphone, name: 'Desktops', tagline: 'All-in-one desktops for office performance', description: 'Space-saving all-in-ones and desktop towers built for offices, labs and government deployments.' },
  { slug: 'monitors', icon: MonitorIcon, name: 'Monitors', tagline: 'Crisp screens, better productivity', description: 'From everyday FHD panels to high-refresh and curved displays for creative and trading desks.' },
  { slug: 'printers', icon: Printer, name: 'Printers', tagline: 'Print faster, work smarter', description: 'Inkjet, laser and all-in-one printers for home offices to high-volume enterprise workflows.' },
  { slug: 'storage-devices', icon: HardDrive, name: 'Storage Devices', tagline: 'SSDs, drives & memory that keep up', description: 'Portable SSDs, external hard drives and memory cards — fast, reliable storage for work and backup.' },
  { slug: 'software', icon: ShieldCheck, name: 'Software', tagline: 'Genuine licenses & subscriptions', description: 'Operating systems, productivity suites and security — licensed and delivered for teams.' },
  { slug: 'laptop-bags', icon: Briefcase, name: 'Laptop Bags', tagline: 'Carry it in style & safety', description: 'Backpacks, briefcases and sleeves engineered to protect your gear on the move.' },
  { slug: 'wireless', icon: Radio, name: 'Wireless', tagline: 'True wireless audio, untethered', description: 'Earbuds, headphones and wireless audio engineered for crystal-clear calls and immersive sound.' },
];

export const pillars = [
  { title: 'Enterprise & government trusted', description: 'Three decades of corporate and government procurement, recognized with distributor and retail-performance awards from HP, Samsung and Flipkart.' },
  { title: 'End-to-end technology, not just hardware', description: 'Hardware, networking and IT solutions under one roof — a single partner for the whole stack.' },
  { title: 'Cost-effective by design', description: 'Genuine products and authorized brand partnerships, priced to make sense at enterprise scale.' },
  { title: 'Nationwide reach', description: 'From our Kolkata roots to Delhi, Mumbai, Bengaluru and beyond — wherever your business operates.' },
];

export const trustStrip = [
  { value: '30+ yrs', label: 'In business, since 1995' },
  { value: '8', label: 'Cities served nationwide' },
  { value: '10+', label: 'Product categories' },
  { value: 'Corp & Govt', label: 'Trusted client base' },
];

/* Brought in line with the figures the rest of the site publishes, which had
   drifted well past these: the homepage stats block and the vertical captions
   were on 90+ stores and 11+ distribution centres while this block still said
   52 and 5.

   Every figure here traces to one the site already carries rather than a new
   claim — stores and distribution centres from the homepage stats block,
   cities from the trust strip's own "8 cities served nationwide" (which this
   block contradicted with 11), and offices from the seven office cities the
   site has been publishing.

   The plus signs are kept rather than written out, matching the homepage, so
   this cannot end up asserting an exact 90 where the rest of the site says
   "or more". */
export const scaleStats = [
  { value: '7', label: 'Offices' },
  { value: '90+', label: 'Retail stores' },
  { value: '11+', label: 'Distribution centres' },
  { value: '8', label: 'Cities' },
];

export const nameHistory = [
  { name: 'Oswal Infotech Private Limited', event: 'Original incorporation', date: 'July 28, 1995' },
  { name: 'Eastern Infoway Private Limited', event: 'Renamed', date: 'December 5, 2000' },
  { name: 'Eastern Infoway Limited', event: 'Converted to a public company', date: 'January 2, 2001' },
  { name: 'Eastern Logica Infoway Limited', event: 'Renamed', date: 'February 3, 2003' },
  { name: 'Logica Infoway Limited', event: 'Renamed', date: 'March 20, 2024' },
];

export type Office = {
  city: string;
  label: string;
  address: string;
  phone: string;
};

export const offices: Office[] = [
  { city: 'Kolkata', label: 'Head Office', address: '2 Saklat Place, 1st Floor, Kolkata, West Bengal – 700072', phone: '+91 7003999192 / 033 4058-0000' },
  { city: 'Delhi', label: 'Corporate Office', address: 'A-78, 3rd Floor, Okhla Phase II, New Delhi – 110020', phone: '+91 7003999192 / 011 4362-8116' },
  { city: 'Bangalore', label: 'Bangalore', address: '14, Sunkalpet Main Road, 1st Floor, Bangalore – 560002', phone: '+91 7003999192' },
  { city: 'Hyderabad', label: 'Hyderabad', address: 'Shop No. 12B, G. Floor, Emarald House, S.D. Road, Telengana – 500003', phone: '+91 7003999192' },
  { city: 'Mumbai', label: 'Mumbai', address: 'Build no. A-7, Gala no. S-102, Anmol Textile Market, Bhiwandi, Mumbai – 421302', phone: '+91 7003999192' },
];

export const socials = [
  { label: 'Facebook', href: 'https://www.facebook.com/people/Logica-Infoway-Ltd/61565989765035/' },
  { label: 'Instagram', href: 'https://www.instagram.com/logicainfowayofficial/' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/logica-infoway/' },
  { label: 'X', href: 'https://x.com/LogicaInfoway' },
  { label: 'YouTube', href: 'https://www.youtube.com/@logicaInfowayofficial' },
];

export type { Product } from './products-data';

/* The scraped catalogue spells a few brands two ways ("Dell" / "DELL",
   "Redmi" / "REDMI"), which showed up as two separate brands in the shop
   filter. Every product is given one spelling per brand here — whichever
   spelling the catalogue itself uses most — so the whole site sees a single
   brand, without editing the catalogue file. */
const brandSpellings = new Map<string, Map<string, number>>();
for (const p of rawProducts) {
  const key = p.brand.trim().toLowerCase();
  const spellings = brandSpellings.get(key) ?? new Map<string, number>();
  spellings.set(p.brand.trim(), (spellings.get(p.brand.trim()) ?? 0) + 1);
  brandSpellings.set(key, spellings);
}
/* How each brand writes its own name. The catalogue has "Wd", "Oppo",
   "Vivo" and "Honor", and files Xiaomi's phones under "Mi"; these are the
   spellings the brands themselves use. A brand not listed here keeps the
   catalogue's most common spelling. */
const PROPER_BRAND_NAMES: Record<string, string> = {
  acer: 'Acer',
  aoc: 'AOC',
  apple: 'Apple',
  asus: 'ASUS',
  brother: 'Brother',
  canon: 'Canon',
  dell: 'Dell',
  epson: 'Epson',
  honor: 'HONOR',
  hp: 'HP',
  lenovo: 'Lenovo',
  logitech: 'Logitech',
  mi: 'Xiaomi',
  microsoft: 'Microsoft',
  microtek: 'Microtek',
  oneplus: 'OnePlus',
  oppo: 'OPPO',
  realme: 'realme',
  redmi: 'Redmi',
  samsung: 'Samsung',
  vivo: 'vivo',
  wd: 'WD',
  xiaomi: 'Xiaomi',
  zebronics: 'Zebronics',
};

const canonicalBrand = new Map<string, string>();
for (const [key, spellings] of brandSpellings) {
  // Most-used spelling wins; on a tie, the one that is not all capitals.
  const [best] = [...spellings.entries()].sort(
    (a, b) => b[1] - a[1] || Number(a[0] === a[0].toUpperCase()) - Number(b[0] === b[0].toUpperCase()),
  );
  canonicalBrand.set(key, PROPER_BRAND_NAMES[key] ?? best[0]);
}

export const products: Product[] = rawProducts.map((p) => {
  const brand = canonicalBrand.get(p.brand.trim().toLowerCase()) ?? p.brand;
  return brand === p.brand ? p : { ...p, brand };
});

/** The categories shown to shoppers (menus, footer, home page, shop): only
 *  those with at least one live product, so a category with nothing on sale
 *  is not offered. One comes back by itself once a product in it is live. */
const liveCategorySlugs = new Set(products.map((p) => p.category));
export const categories: Category[] = allCategories.filter((c) => liveCategorySlugs.has(c.slug));

export const formatINR = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
