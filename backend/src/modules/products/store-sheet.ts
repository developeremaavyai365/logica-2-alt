import { toNumber } from '../sap-import/row-validator';
import { SheetRow } from '../sap-import/sap-import.types';
import { BulkContext, BulkPlan, MAX_PRICE_RUPEES, STATUS_WORDS, cellString, key, single } from './bulk-listing';
import { TitleFormatRule, buildTitle, pickTitleFormat } from './title-format';
import {
  EMPTY_LISTING,
  GST_RATES,
  Listing,
  ListingColour,
  SPEC_TEMPLATES,
  barcodeProblem,
  checkListing,
  isValidGtin,
  listingChanges,
  slugify,
} from './listing-rules';

/* The store's own product sheet, as the company fills it: one row per
   colour, the SAP item number in "Product ID", the stock description in
   "SKU", photos in "Photo 1 … 4" and highlights in "Key highlights 1 … 5".

   Rows of the same model, variant and category become one product whose
   colours are the rows; each colour is linked to its item number, with the
   row's MRP, selling price (MOP) and live units. A row with no model name is
   added on its own as a draft, titled from its stock description, so it can
   be finished later. The specs a phone needs (RAM, storage, OS, processor,
   display, camera, battery) are read from the Variant, the stock description
   and the highlights; whatever cannot be found is listed.

   Kept apart from the database, like bulk-listing.ts. */

type StoreField =
  | 'itemCode'
  | 'sku'
  | 'category'
  | 'brand'
  | 'modelName'
  | 'modelNumber'
  | 'partNumber'
  | 'variant'
  | 'colour'
  | 'title'
  | 'status'
  | 'mrp'
  | 'price'
  | 'liveUnits'
  | 'inStock'
  | 'ean'
  | 'gstRatePercent'
  | 'hsnCode'
  | 'description'
  | 'inTheBox'
  | 'otherSpecs'
  | 'warranty'
  | 'warrantyPeriod'
  | 'warrantyServiceType'
  | 'warrantyCovered'
  | 'countryOfOrigin'
  | 'manufacturerDetails'
  | 'packerDetails'
  | 'importerDetails'
  | 'packageLengthCm'
  | 'packageBreadthCm'
  | 'packageHeightCm'
  | 'packageWeightKg'
  | 'videoUrl';

/** Headings (as `key` reduces them) for each field. */
const HEADINGS: Record<StoreField, string[]> = {
  itemCode: ['productid', 'itemno', 'itemcode', 'sapcode', 'itemnumber'],
  sku: ['sku', 'itemdescription', 'sapname'],
  category: ['category', 'categoryname'],
  brand: ['brand', 'brandname'],
  modelName: ['modelname', 'model'],
  modelNumber: ['modelnumber', 'modelno', 'modelid'],
  partNumber: ['partnumber', 'partno', 'mpn'],
  variant: ['variant'],
  colour: ['color', 'colour'],
  title: ['title', 'producttitle'],
  status: ['status'],
  mrp: ['mrp'],
  price: ['sellingprice', 'mop', 'price'],
  liveUnits: ['liveunits', 'stock', 'instockunits', 'units'],
  inStock: ['instock'],
  ean: ['eanbarcode', 'ean', 'barcode'],
  gstRatePercent: ['gstpercent', 'gst'],
  hsnCode: ['hsncode', 'hsn'],
  description: ['description', 'productdescription'],
  inTheBox: ['whatsinthebox', 'inthebox'],
  otherSpecs: ['otherspecs'],
  warranty: ['warrantysummary', 'warranty'],
  warrantyPeriod: ['warrantyperiod'],
  warrantyServiceType: ['warrantyservicetype'],
  warrantyCovered: ['coveredinwarranty'],
  countryOfOrigin: ['countryoforigin'],
  manufacturerDetails: ['manufacturerdetails'],
  packerDetails: ['packerdetails'],
  importerDetails: ['importerdetails'],
  packageLengthCm: ['lengthcm', 'length'],
  packageBreadthCm: ['breadthcm', 'breadth'],
  packageHeightCm: ['heightcm', 'height'],
  packageWeightKg: ['weightkg', 'weight'],
  videoUrl: ['videolink', 'video', 'videourl'],
};

export interface StoreHeader {
  index: number;
  columns: Partial<Record<StoreField, number>>;
  /** "Photo 1 (Front)", "Photo 2 (Back)" …, in order. */
  photoColumns: number[];
  /** "Key highlights 1" … "Key highlights 5", in order. */
  highlightColumns: number[];
  ignored: string[];
}

/** The store's layout: a SKU and a Color column next to the product's own
 *  columns. Null for any other sheet (the bulk template is read as before). */
export function locateStoreHeader(rows: SheetRow[]): StoreHeader | null {
  for (let index = 0; index < Math.min(rows.length, 10); index++) {
    const keys = rows[index].cells.map((c) => key(c));
    if (!keys.includes('sku') || !(keys.includes('color') || keys.includes('colour'))) continue;
    const columns: Partial<Record<StoreField, number>> = {};
    const photoColumns: number[] = [];
    const highlightColumns: number[] = [];
    const ignored: string[] = [];
    keys.forEach((k, i) => {
      if (!k) return;
      if (/^photos?\d/.test(k) || /^photo\d/.test(k)) return void photoColumns.push(i);
      if (/^keyhighlights?\d/.test(k) || /^highlight\d/.test(k)) return void highlightColumns.push(i);
      const field = (Object.keys(HEADINGS) as StoreField[]).find((f) => columns[f] === undefined && HEADINGS[f].includes(k));
      // "MRP (₹) *" reduces to "mrp"; "Selling price (₹) *" to "sellingprice".
      if (field) columns[field] = i;
      else ignored.push(String(rows[index].cells[i] ?? '').trim());
    });
    if (columns.itemCode === undefined) continue;
    return { index, columns, photoColumns, highlightColumns, ignored };
  }
  return null;
}

/* ── Reading values ─────────────────────────────────────────────────── */

/** A cell's text, with the placeholders people put in empty cells removed. */
const value = (cell: unknown): string => {
  const text = single(cell);
  return /^[-–—]+$|^n\/?a$/i.test(text) ? '' : text;
};

/** Words as a shop writes them, whatever SAP's capitals: an all-capitals
 *  word of letters in title case ("MIST BLUE" → "Mist Blue"), a code with
 *  digits in capitals ("MG6L4HN/A", "128GB", "5G"), a few product words as
 *  their makers spell them, and any word already in mixed case kept. */
const SPELLINGS: Record<string, string> = { iphone: 'iPhone', ipad: 'iPad', macbook: 'MacBook', airpods: 'AirPods' };
export function titleCase(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => {
      const spelled = SPELLINGS[word.toLowerCase()];
      if (spelled) return spelled;
      if (/\d/.test(word)) return word.toUpperCase();
      if (/[a-z]/.test(word) && /[A-Z]/.test(word)) return word;
      return word.toLowerCase().replace(/(^|[(/-])([a-z])/g, (_, p, c: string) => p + c.toUpperCase());
    })
    .join(' ');
}

/** The model name as the title writes it ("IPHONE 15" in "Apple iPhone 15
 *  (Black, 128 GB)" is "iPhone 15"), without the brand in front of it
 *  ("REALME 16 5G" for realme is "16 5G"), and 5G / 4G in capitals. */
function modelAsWritten(model: string, title: string, brand: string): string {
  let m = model.replace(/\s+/g, ' ').trim();
  if (brand && m.toLowerCase().startsWith(`${brand.toLowerCase()} `)) m = m.slice(brand.length + 1);
  const at = /[a-z]/.test(m) || !title ? -1 : title.toLowerCase().indexOf(m.toLowerCase());
  const written = at >= 0 ? title.slice(at, at + m.length) : /[a-z]/.test(m) ? m : titleCase(m);
  return written.replace(/\b([2-5])g\b/gi, '$1G');
}

/** Brands as the shop names them, where the sheet uses another name or
 *  SAP's capitals hide how the maker writes it. */
const BRAND_NAMES: Record<string, string> = {
  'google pixel': 'Google',
  pixel: 'Google',
  google: 'Google',
  mi: 'Xiaomi',
  xiaomi: 'Xiaomi',
  poco: 'POCO',
  oppo: 'OPPO',
  vivo: 'vivo',
  realme: 'realme',
  redmi: 'Redmi',
  iqoo: 'iQOO',
  oneplus: 'OnePlus',
  honor: 'HONOR',
  motorola: 'Motorola',
  nothing: 'Nothing',
  apple: 'Apple',
  samsung: 'Samsung',
};

/** A size in GB or TB: "8" → "8 GB", "1TB" → "1 TB". */
const size = (text: string): string | null => {
  const m = /^(\d+(?:\.\d+)?)\s*(tb|gb)?$/i.exec(text.trim());
  if (!m) return null;
  return `${m[1]} ${(m[2] ?? (Number(m[1]) <= 4 && text.includes('.') ? 'TB' : 'GB')).toUpperCase()}`;
};

/** RAM and storage from the Variant ("8/128", "12/256", "128") or, failing
 *  that, the stock description ("8GB 128GB", "12GB 256GB"). */
export function ramAndStorage(variant: string, sku: string): { ram: string | null; storage: string | null } {
  const v = variant.replace(/\s+/g, '');
  const pair = /^(\d+(?:\.\d+)?)(?:gb)?[/+x](\d+(?:\.\d+)?)(gb|tb)?$/i.exec(v);
  if (pair) return { ram: size(pair[1]), storage: size(pair[2] + (pair[3] ?? '')) };
  const one = /^(\d+(?:\.\d+)?)(gb|tb)?$/i.exec(v);
  if (one && Number(one[1]) >= 16) return { ram: null, storage: size(one[1] + (one[2] ?? '')) };
  const sizes = [...sku.matchAll(/(\d+(?:\.\d+)?)\s?(GB|TB)\b/gi)].map((m) => `${m[1]} ${m[2].toUpperCase()}`);
  if (sizes.length >= 2) return { ram: sizes[0], storage: sizes[1] };
  if (sizes.length === 1) return { ram: null, storage: sizes[0] };
  return { ram: null, storage: null };
}

/** The specs a phone or tablet listing needs, read from the highlights.
 *  Each finds the first highlight that says it; null when none does. */
export function specsFromHighlights(brand: string, highlights: string[]) {
  const all = highlights.join(' | ');
  const about = (words: RegExp) => highlights.find((h) => words.test(h.split(':')[0] ?? h)) ?? highlights.find((h) => words.test(h)) ?? '';

  const displayLine = about(/display|screen/i);
  const inches = /(\d+(?:\.\d+)?)\s?(?:-|‑)?\s?(?:inch|in\b|″|")/i.exec(displayLine) ?? /(\d+(?:\.\d+)?)\s?(?:-|‑)?\s?(?:inch|″|")/i.exec(all);
  const cm = /(\d+(?:\.\d+)?)\s?cm/i.exec(displayLine);
  const display = inches ? `${cm ? `${cm[1]} cm (${inches[1]} inch)` : `${inches[1]} inch`}` : null;

  // A chip by name, or failing that the cores and speed the sheet gives
  // ("an octa-core processor (up to 1.8 GHz)" → "Octa-core, up to 1.8 GHz").
  const cores = /\b(octa|hexa|quad)[\s-]core\b[^.|]{0,40}?(?:up to\s*)?(\d(?:\.\d+)?)\s?GHz/i.exec(all);
  const processor = chipName(about(/processor|performance|chip|chipset/i)) ?? chipName(all) ?? (cores ? `${cores[1].charAt(0).toUpperCase()}${cores[1].slice(1).toLowerCase()}-core, up to ${cores[2]} GHz` : null);

  // Battery: its mAh, or for a phone that gives none (iPhone) its video
  // playback time.
  const battery = /(\d{1,2}[,.]?\d{3})\s?mah/i.exec(all);
  const playback = /up to (\d{1,3}) hours? (?:of )?video playback/i.exec(all);
  const batteryCapacity = battery ? `${battery[1].replace(/[,.]/g, '')} mAh` : playback ? `Up to ${playback[1]} hours video playback` : null;

  // RAM, for a variant that gives only the storage ("with 6 GB RAM").
  const ramMatch = /(\d{1,2})\s?GB(?:\s+of)?\s+RAM/i.exec(all);
  const ram = ramMatch ? `${ramMatch[1]} GB` : null;

  // Cameras: each megapixel figure is the front camera's when "front" or
  // "selfie" follows it (before the next figure), otherwise a rear one's.
  // A heading before the colon often repeats the figures, so only the text
  // after it is read, unless only the heading has them ("50MP AI Rear
  // Camera: Capture detailed photos…").
  const cameraLine = about(/camera/i);
  const colon = cameraLine.indexOf(':');
  const after = colon > 0 && colon < 90 ? cameraLine.slice(colon + 1) : cameraLine;
  const body = /\d{1,3}\s?MP/i.test(after) ? after : cameraLine;
  const figures = [...body.matchAll(/(\d{1,3})\s?MP/gi)];
  const rearMp: string[] = [];
  const frontMp: string[] = [];
  figures.forEach((m, i) => {
    const until = figures[i + 1]?.index ?? body.length;
    // Only to the end of its clause: neither "2MP macro lens for detailed
    // shots. The Front Camera supports…" nor "2MP macro lens, or snap clear
    // selfies on the 12MP front camera" is a 2MP front camera.
    const after = body.slice(m.index! + m[0].length, Math.min(until, m.index! + m[0].length + 45)).split(/\.\s|;|,/)[0];
    (/front|selfie/i.test(after) ? frontMp : rearMp).push(`${Number(m[1])} MP`);
  });
  const primaryCamera = rearMp.length ? rearMp.join(' + ') : null;
  const secondaryCamera = frontMp.length ? frontMp[0] : null;

  const isApple = /apple|iphone|ipad/i.test(brand);
  const android = /android\s?(\d+)/i.exec(all);
  const ios = /i(?:pad)?os\s?(\d+)/i.exec(all);
  const os = isApple ? 'iOS' : 'Android';
  const osVersion = isApple ? (ios ? `${/ipad/i.test(all) ? 'iPadOS' : 'iOS'} ${ios[1]}` : null) : android ? `Android ${android[1]}` : null;

  return { display, processor, batteryCapacity, primaryCamera, secondaryCamera, os, osVersion, ram };
}

/** The specs from the highlights, and from the description for any the
 *  highlights do not give ("a vibrant 6.7-inch Super AMOLED display", "a
 *  5000mAh battery"), or give only as a bare chip maker ("the latest 4nm
 *  Snapdragon processor" when the description names "Snapdragon 6 Gen 3"). */
export function specsWithDescription(brand: string, highlights: string[], description: string) {
  const fromHighlights = specsFromHighlights(brand, highlights);
  if (!description.trim()) return fromHighlights;
  const fromDescription = specsFromHighlights(brand, [description]);
  const merged = { ...fromHighlights };
  for (const k of Object.keys(merged) as (keyof typeof merged)[]) {
    if (merged[k] == null && fromDescription[k] != null) (merged as Record<string, unknown>)[k] = fromDescription[k];
  }
  const bare = merged.processor && !/\s/.test(merged.processor);
  if (bare && fromDescription.processor?.toLowerCase().startsWith(`${merged.processor!.toLowerCase()} `)) merged.processor = fromDescription.processor;
  return merged;
}

/** The chip's name in a sentence: "Snapdragon 8 Elite", "Dimensity 7300-Max",
 *  "Helio G99", "Exynos 1480", "Tensor G4", "A16 Bionic", "T8300". The words
 *  after the maker's name are taken while they are part of the name. Where
 *  the maker is named more than once ("a 4nm Snapdragon processor
 *  (Snapdragon 6 Gen 3)"), the fullest name wins. */
export function chipName(text: string): string | null {
  let best: string[] | null = null;
  for (const start of text.matchAll(/\b(snapdragon|dimensity|helio|exynos|tensor|unisoc|kirin)\b/gi)) {
    const words = text.slice(start.index).split(/[\s,;()|:]+/);
    const name = [words[0]];
    for (const w of words.slice(1)) {
      if (/^(5g|4g)$/i.test(w) || /^(octa|hexa|quad)/i.test(w) || /^(chip|chipset|processor|paired|with|for|and|platform|soc|mobile)$/i.test(w)) break;
      if (/^(gen|elite|ultra|pro|max|plus|turbo|edge)$/i.test(w) || /^[a-z]?\d+[a-z]{0,2}\+?(-[a-z]+)?$/i.test(w)) name.push(w);
      else break;
      if (name.length >= 5) break;
    }
    if (!best || name.length > best.length) best = name;
  }
  if (best) {
    const brand = best[0].charAt(0).toUpperCase() + best[0].slice(1).toLowerCase();
    return [brand, ...best.slice(1)].join(' ');
  }
  // Apple's chips only where they are called one ("A16 Bionic", "A19 Pro
  // chip", "A18 chip"), not a model name like "Galaxy Tab A11+" or "A07".
  const apple = /\b(A1\d)\s+(Bionic|Pro)\b/.exec(text) ?? /\b(A1\d)\s+chip\b/.exec(text);
  if (apple) return apple.slice(1).filter(Boolean).join(' ');
  const unisoc = /\b(T\d{3,4})\b/.exec(text);
  return unisoc ? unisoc[1] : null;
}

/** A swatch colour and family for a colour's name, by its telling word. */
const SWATCHES: [RegExp, string, string][] = [
  [/black|charcoal|obsidian|graphite|carbon|midnight|onyx|jet/i, '#1f1f1f', 'Black'],
  [/white|silver ?white|starlight|cream|ivory|pearl/i, '#f2f2f0', 'White'],
  [/silver|titanium|steel/i, '#c4c4c4', 'Silver'],
  [/gr[ae]y|space/i, '#7a7a7a', 'Grey'],
  [/gold|champagne|sand/i, '#d4b373', 'Gold'],
  [/yellow|lime/i, '#f2d34b', 'Yellow'],
  [/orange|amber|sunset/i, '#f08a3c', 'Orange'],
  [/red|crimson|passion|ruby/i, '#c6303c', 'Red'],
  [/pink|rose|blush|sakura|peach/i, '#f2a6bd', 'Pink'],
  [/purple|violet|lavender|lilac|mauve/i, '#a48bd1', 'Purple'],
  [/blue|navy|ocean|sky|ice|aqua|monsoon|cyan|teal/i, '#3f6fb6', 'Blue'],
  [/green|mint|sage|olive|emerald|jade|tea/i, '#5c8f6b', 'Green'],
  [/brown|bronze|copper|mocha/i, '#8a5a3c', 'Brown'],
];

export function swatchFor(name: string): { hex: string; family: string[] } {
  const found = SWATCHES.find(([re]) => re.test(name));
  return found ? { hex: found[1], family: [found[2]] } : { hex: '#9e9e9e', family: [] };
}

/** The category a row is in: its Category cell, or its stock description
 *  ("Mobile Set …", "TABLET …") when the cell is empty. */
const CATEGORY_WORDS: Record<string, string> = {
  tab: 'tablets',
  tabs: 'tablets',
  tablet: 'tablets',
  tablets: 'tablets',
  mobile: 'mobile-phones',
  mobiles: 'mobile-phones',
  mobileset: 'mobile-phones',
  phone: 'mobile-phones',
  phones: 'mobile-phones',
  smartphone: 'mobile-phones',
  smartphones: 'mobile-phones',
};

/* ── The plan ───────────────────────────────────────────────────────── */

/** An item number to link to a product (and colour), with the price and
 *  stock the store's sheet gives it. */
export interface StoreLink {
  rowNumber: number;
  sapCode: string;
  sapName: string;
  brand: string | null;
  stock: number;
  mrpInPaise: number | null;
  mopInPaise: number;
  colourKey: string | null;
  /** The name the shop shows for it: the product title in this colour. */
  title: string;
}

export interface StorePlan extends BulkPlan {
  /** Per planned product (same order as toCreate, then toUpdate), its links. */
  createLinks: StoreLink[][];
  updateLinks: StoreLink[][];
  /** Drive (or other) photo addresses to fetch and store when applied. */
  photoCount: number;
}

interface StoreRow {
  rowNumber: number;
  itemCode: string;
  get: (field: StoreField) => string;
  raw: (field: StoreField) => unknown;
  photos: string[];
  highlights: string[];
}

export interface StoreContext extends BulkContext {
  /** Item numbers linked to a product, by item number in lower case. */
  linkedCodes: Map<string, string>;
}

const rupeesToPaise = (raw: unknown, name: string, errors: string[]): number | null => {
  const text = value(raw);
  if (!text) return null;
  const n = toNumber(raw);
  if (n === null || n <= 0 || n > MAX_PRICE_RUPEES) {
    errors.push(`${name} "${text}" is not a price.`);
    return null;
  }
  return Math.round(n * 100);
};

/** Reads every row of the store's sheet into products, grouped by model.
 *  Changes nothing. */
export function planStoreSheet(rows: SheetRow[], header: StoreHeader, ctx: StoreContext): StorePlan {
  const plan: StorePlan = { toCreate: [], toUpdate: [], unchanged: 0, rejected: 0, issues: [], priceAlerts: [], newBrands: [], createLinks: [], updateLinks: [], photoCount: 0 };
  const categoryByKey = new Map(ctx.categories.flatMap((c) => [[key(c.slug), c.slug] as const, [key(c.name), c.slug] as const]));
  const brandByKey = new Map(ctx.brands.map((b) => [b.toLowerCase(), b]));
  const seenCodes = new Map<string, number>();
  const barcodeRows = new Map<string, number>();

  // Read the rows.
  const read: StoreRow[] = [];
  for (const row of rows) {
    const cell = (f: StoreField) => (header.columns[f] === undefined ? undefined : row.cells[header.columns[f]!]);
    const itemCode = value(cell('itemCode')).toUpperCase();
    const sku = value(cell('sku'));
    if (!itemCode && !sku && !value(cell('modelName'))) continue;
    read.push({
      rowNumber: row.rowNumber,
      itemCode,
      get: (f) => value(cell(f)),
      raw: (f) => cell(f),
      photos: header.photoColumns.map((i) => value(row.cells[i])).filter(Boolean),
      highlights: header.highlightColumns.map((i) => cellString(row.cells[i]).replace(/\s+/g, ' ').trim()).filter((h) => h && !/^[-–—]+$/.test(h)),
    });
  }

  const categoryOf = (r: StoreRow): string | null => {
    const typed = key(r.get('category'));
    if (typed) return categoryByKey.get(typed) ?? CATEGORY_WORDS[typed] ?? null;
    const first = key(r.get('sku').split(/\s+/).slice(0, 2).join(' '));
    const word = key(r.get('sku').split(/\s+/)[0] ?? '');
    return CATEGORY_WORDS[first] ?? CATEGORY_WORDS[word] ?? null;
  };
  const brandOf = (typed: string, sku: string) => {
    const fromSku = sku.split(/\s+/).find((w) => brandByKey.has(w.toLowerCase()) || BRAND_NAMES[w.toLowerCase()]) ?? "";
    const raw = typed || fromSku;
    const spelled = BRAND_NAMES[raw.toLowerCase()];
    const text = spelled ?? raw;
    const known = brandByKey.get(text.toLowerCase());
    if (known) return known;
    const named = spelled ?? titleCase(text);
    if (named && !brandByKey.has(named.toLowerCase())) brandByKey.set(named.toLowerCase(), named);
    if (named) plan.newBrands.push(named);
    return named;
  };

  // Group the rows: same category, brand, model and variant.
  const groups = new Map<string, StoreRow[]>();
  for (const r of read) {
    const model = r.get('modelName');
    const g = model ? `${categoryOf(r)}|${r.get('brand').toLowerCase()}|${model.toLowerCase().replace(/\s+/g, ' ')}|${r.get('variant').replace(/\s+/g, '').toLowerCase()}` : `row:${r.rowNumber}`;
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }

  for (const group of groups.values()) {
    const lead = group[0];
    const rowsText = group.length === 1 ? `Row ${lead.rowNumber}` : `Rows ${group.map((r) => r.rowNumber).join(', ')}`;
    const errors: string[] = [];
    const warnings: string[] = [];
    const missing: string[] = [];

    // Item numbers: each once in the sheet.
    for (const r of group) {
      if (!r.itemCode) errors.push(`Row ${r.rowNumber} has no item number (Product ID).`);
      else if (seenCodes.has(r.itemCode)) errors.push(`Item number ${r.itemCode} is also on row ${seenCodes.get(r.itemCode)}.`);
      else seenCodes.set(r.itemCode, r.rowNumber);
    }

    const categorySlug = categoryOf(lead);
    const known = categorySlug && ctx.categories.some((c) => c.slug === categorySlug);
    if (!categorySlug) errors.push(`No category: fill in Category (e.g. Mobile Phones).`);
    else if (!known) errors.push(`"${lead.get('category') || categorySlug}" is not a category on the site.`);

    const brandName = brandOf(lead.get('brand'), lead.get('sku'));
    if (!brandName) errors.push('No brand.');

    const next: Listing = { ...EMPTY_LISTING, specs: [], colours: [], categorySlug: categorySlug ?? '', brandName };
    const sku = lead.get('sku');
    const modelText = lead.get('modelName');
    const complete = !!modelText;

    // Prices and stock: the model's MRP and selling price (its colours each
    // have their own, through their item numbers).
    const prices = group.map((r) => {
      const rowErrors: string[] = [];
      const mrp = rupeesToPaise(r.raw('mrp'), `Row ${r.rowNumber}: the MRP`, rowErrors);
      const mop = rupeesToPaise(r.raw('price'), `Row ${r.rowNumber}: the selling price`, rowErrors);
      errors.push(...rowErrors);
      if (mrp !== null && mop !== null && mop > mrp) errors.push(`Row ${r.rowNumber}: the selling price is above the MRP.`);
      const units = toNumber(r.raw('liveUnits'));
      return { r, mrp, mop, units: units !== null && units > 0 ? Math.floor(units) : 0 };
    });
    next.mrpInPaise = prices.find((p) => p.mrp !== null)?.mrp ?? null;
    next.priceInPaise = Math.min(...prices.map((p) => p.mop ?? Infinity));
    if (!Number.isFinite(next.priceInPaise)) next.priceInPaise = 0;
    if (next.mrpInPaise !== null && next.priceInPaise > next.mrpInPaise) next.mrpInPaise = Math.max(...prices.map((p) => p.mrp ?? 0));
    next.inStock = prices.some((p) => p.units > 0);
    if (prices.some((p) => p.mop === null)) warnings.push(`${prices.filter((p) => p.mop === null).length} row(s) have no selling price, so their item number is not linked yet.`);

    // Model, title and text.
    next.modelName = complete ? modelAsWritten(modelText, lead.get('title'), brandName) : null;
    next.modelNumber = lead.get('modelNumber') || null;
    next.partNumber = lead.get('partNumber') || null;
    const text = (field: StoreField, max: number) => {
      const t = lead.get(field);
      if (t.length > max) errors.push(`${field} is longer than ${max} characters.`);
      return t || null;
    };
    next.inTheBox = text('inTheBox', 500);
    next.warranty = text('warranty', 300);
    next.warrantyPeriod = text('warrantyPeriod', 100);
    next.warrantyServiceType = text('warrantyServiceType', 300);
    next.warrantyCovered = text('warrantyCovered', 1000);
    next.countryOfOrigin = text('countryOfOrigin', 60);
    next.manufacturerDetails = text('manufacturerDetails', 500);
    next.packerDetails = text('packerDetails', 500);
    next.importerDetails = text('importerDetails', 500);
    next.description = cellString(lead.raw('description')).trim().replace(/^[-–—]+$/, '');
    if (next.description.length > 8000) errors.push('The description is longer than 8,000 characters.');
    next.highlights = lead.highlights;
    const video = lead.get('videoUrl');
    if (video && /^https:\/\/\S{4,500}$/.test(video)) next.videoUrl = video;

    for (const [field, max] of [
      ['packageLengthCm', 1000],
      ['packageBreadthCm', 1000],
      ['packageHeightCm', 1000],
      ['packageWeightKg', 500],
    ] as const) {
      const n = toNumber(lead.raw(field));
      if (lead.get(field) && (n === null || n < 0 || n > max)) warnings.push(`${field} "${lead.get(field)}" was left out: not a number from 0 to ${max}.`);
      else if (n !== null) next[field] = Math.round(n * 1000) / 1000;
    }

    // Tax.
    const hsn = lead.get('hsnCode').replace(/\s/g, '');
    if (hsn && !/^\d{4,8}$/.test(hsn)) warnings.push(`HSN code "${hsn}" is not 4 to 8 digits, so it was left blank: correct it.`);
    else next.hsnCode = hsn || null;
    const gstText = lead.get('gstRatePercent').replace(/%$/, '');
    if (gstText) {
      let rate = toNumber(gstText);
      const raw = lead.raw('gstRatePercent');
      if (typeof raw === 'number' && raw > 0 && raw < 1) rate = Math.round(raw * 100);
      if (rate !== null && GST_RATES.includes(rate)) next.gstRatePercent = rate;
      else errors.push(`GST % "${gstText}" should be one of ${GST_RATES.join(', ')}.`);
    }

    // Specs: RAM and storage, then what the highlights say.
    const sizes = ramAndStorage(lead.get('variant'), sku);
    const fromText = specsWithDescription(brandName, lead.highlights, cellString(lead.raw('description')));
    const ram = sizes.ram ?? fromText.ram;
    const storage = sizes.storage;
    if (storage && !/^(16|32|64|128|256|512) GB$|^[1-4] TB$/.test(storage)) warnings.push(`Storage "${storage}" is not a usual size: check the Variant.`);
    const template = SPEC_TEMPLATES[next.categorySlug] ?? [];
    const storageLabel = template.find((f) => /storage/i.test(f.label))?.label ?? 'Storage';
    const put = (label: string, v: string | null) => {
      if (v && !next.specs.some((s) => s.label.toLowerCase() === label.toLowerCase())) next.specs.push({ label, value: v });
    };
    put('RAM', ram);
    put(storageLabel, storage);
    if (!ram && !storage && lead.get('variant')) next.variant = lead.get('variant');
    if (['mobile-phones', 'tablets'].includes(next.categorySlug)) {
      const s = fromText;
      put('Operating System', s.os);
      put('Operating System Version Name', s.osVersion);
      put('Processor', s.processor);
      put('Display Size', s.display);
      put('Primary Camera', s.primaryCamera);
      put('Secondary Camera', s.secondaryCamera);
      put('Battery Capacity', s.batteryCapacity);
    }
    for (const line of cellString(lead.raw('otherSpecs')).split('\n')) {
      const colon = line.indexOf(':');
      if (colon > 0) put(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
    }

    // Colours: one per row with a colour, each with its own photos, barcode
    // and stock; two rows of the same colour share it.
    const links: StoreLink[] = [];
    for (const p of prices) {
      const colourName = titleCase(p.r.get('colour'));
      let colourKey: string | null = null;
      if (colourName && complete) {
        colourKey = slugify(colourName) || null;
        let colour = next.colours.find((c) => c.key === colourKey);
        if (!colour && colourKey) {
          const { hex, family } = swatchFor(colourName);
          colour = { key: colourKey, name: colourName, hex, family, images: [], inStock: null, ean: null };
          next.colours = [...next.colours, colour];
        }
        if (colour) {
          colour.images = [...new Set([...colour.images, ...p.r.photos])];
          colour.inStock = (colour.inStock ?? false) || p.units > 0;
          const ean = p.r.get('ean').replace(/[\s-]/g, '');
          if (ean && !isValidGtin(ean)) errors.push(`Row ${p.r.rowNumber}: EAN "${ean}" is not a valid barcode.`);
          else if (ean && !colour.ean) colour.ean = ean;
        }
      } else {
        const ean = p.r.get('ean').replace(/[\s-]/g, '');
        if (ean && isValidGtin(ean)) next.ean = next.ean ?? ean;
        next.gallery = [...new Set([...next.gallery, ...p.r.photos])];
      }
      if (p.r.itemCode && p.mop !== null) {
        links.push({
          rowNumber: p.r.rowNumber,
          sapCode: p.r.itemCode,
          sapName: p.r.get('sku') || p.r.itemCode,
          brand: brandName || null,
          stock: p.units,
          mrpInPaise: p.mrp,
          mopInPaise: p.mop,
          colourKey,
          title: '',
        });
      }
    }
    if (next.colours.length > 0) next.gallery = next.colours.find((c) => c.images.length)?.images ?? next.gallery;
    plan.photoCount += new Set([...next.gallery, ...next.colours.flatMap((c) => c.images)]).size;

    // The title: from the brand's format for a complete row, else the stock
    // description ("Mobile Set SAMSUNG F17 5G 8GB 128GB Black" → "Samsung F17 5G 8GB 128GB Black").
    if (complete) {
      next.titleAuto = true;
      const { pattern } = pickTitleFormat(brandName, next.categorySlug, ctx.titleFormats as TitleFormatRule[]);
      const input = { brand: brandName, modelName: next.modelName, modelNumber: next.modelNumber, variant: next.variant, specs: next.specs };
      next.name = buildTitle(pattern, input, next.colours[0]?.name ?? null);
      // Each item number is named as its colour of the product.
      for (const l of links) {
        const colour = next.colours.find((c) => c.key === l.colourKey);
        l.title = colour ? buildTitle(pattern, input, colour.name) : next.name;
      }
    } else {
      next.titleAuto = false;
      next.name = titleCase(sku.replace(/^(mobile set|tablet|tab)\s+/i, '')).replace(/^([A-Za-z]+)/, (w) => brandByKey.get(w.toLowerCase()) ?? w).slice(0, 200) || lead.itemCode;
      for (const l of links) l.title = next.name;
    }

    // Barcodes: valid, and not on another product or row.
    if (errors.length === 0) {
      const problem = barcodeProblem(next);
      if (problem) errors.push(problem);
      const existingSlug = links.map((l) => ctx.linkedCodes.get(l.sapCode.toLowerCase())).find(Boolean);
      for (const code of [next.ean, ...next.colours.map((c) => c.ean)]) {
        if (!code) continue;
        const owner = ctx.barcodeOwners.get(code);
        if (owner && owner.slug !== existingSlug) errors.push(`The EAN ${code} is already on "${owner.name}".`);
        else if (barcodeRows.has(code)) errors.push(`The EAN ${code} is also on row ${barcodeRows.get(code)}.`);
      }
    }

    const report = (severity: 'error' | 'warning', messages: string[]) =>
      messages.forEach((message) => plan.issues.push({ rowNumber: lead.rowNumber, product: next.name || sku || lead.itemCode, severity, message }));

    if (errors.length) {
      report('error', errors.map((e) => (group.length > 1 && !/^Row/.test(e) ? `${rowsText}: ${e}` : e)));
      plan.rejected += group.length;
      continue;
    }
    for (const code of [next.ean, ...next.colours.map((c) => c.ean)]) if (code) barcodeRows.set(code, lead.rowNumber);

    // Live, or not yet: Active when the sheet says so and nothing is missing
    // (the item numbers supply price and stock); otherwise Not live yet, with
    // what it still needs.
    const wanted = group.some((r) => STATUS_WORDS[key(r.get('status'))] === 'ACTIVE');
    // A spec line the sheet's text never gives (an iPhone's battery size) is
    // left off the spec table rather than holding back a listing whose
    // details are all filled in: the sheet has no column for it.
    const checks = checkListing(next, links.length > 0, false);
    const specLine = (m: string) => /^Fill in "/.test(m);
    const blocking = checks.blocking.filter((m) => !specLine(m));
    const unread = checks.blocking.filter(specLine).map((m) => m.replace(/^Fill in "(.*)"\.$/, '$1'));
    if (unread.length && complete) warnings.push(`The text never gives the ${unread.join(', ')}, so the spec table leaves ${unread.length === 1 ? 'it' : 'them'} out. To show ${unread.length === 1 ? 'it' : 'them'}, add a line like "${unread[0]}: …" in Other specs.`);
    if (!complete) {
      next.status = 'DRAFT';
      missing.push('Only the item number and stock description are filled in: add the model name, colour, prices, photos and details.');
    } else if (wanted && blocking.length === 0) {
      next.status = 'ACTIVE';
    } else {
      next.status = 'DRAFT';
      if (blocking.length) missing.push(`Saved as Not live yet: ${blocking.join(' ')}`);
    }
    if (group.length > 1) warnings.unshift(`${rowsText} are one product with ${next.colours.length} colour${next.colours.length === 1 ? '' : 's'}: ${next.colours.map((c) => c.name).join(', ')}.`);
    report('warning', [...warnings, ...missing]);

    // A new product, or the one its item numbers are already linked to.
    const existingSlug = links.map((l) => ctx.linkedCodes.get(l.sapCode.toLowerCase())).find((s) => s && ctx.existing.has(s));
    const existing = existingSlug ? ctx.existing.get(existingSlug) : undefined;
    if (existing) {
      // Photos already stored stay: the sheet's Drive links are only fetched
      // for a product, or colour, that has none yet.
      const base = existing.listing;
      if (base.gallery.length) next.gallery = base.gallery;
      next.colours = next.colours.map((c) => {
        const had = base.colours.find((b) => b.key === c.key);
        return had && had.images.length ? { ...c, images: had.images } : c;
      });
      if (base.status !== 'DRAFT' && next.status === 'DRAFT' && complete) next.status = base.status;
      // An unchanged listing is still planned (with no changes): its item
      // numbers may bring a new price or stock.
      const changes = listingChanges(base, next);
      if (changes.length === 0) plan.unchanged++;
      plan.toUpdate.push({ rowNumber: lead.rowNumber, slug: existing.slug, before: base, listing: changes.length ? next : base, changes });
      plan.updateLinks.push(links);
    } else {
      plan.toCreate.push({ rowNumber: lead.rowNumber, listing: next });
      plan.createLinks.push(links);
    }
  }

  plan.newBrands = [...new Set(plan.newBrands)].filter((b) => [...plan.toCreate, ...plan.toUpdate].some((p) => p.listing.brandName === b));
  return plan;
}

/* ── Photos from Google Drive ───────────────────────────────────────── */

/** The file id of a Google Drive link, or null for any other address. */
export function driveFileId(url: string): string | null {
  const m = /drive\.google\.com\/(?:file\/d\/|open\?(?:[^#]*&)?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/.exec(url);
  return m ? m[1] : null;
}

/** Where a photo's bytes can be fetched from: a Drive file's download
 *  address, or the address itself. */
export function photoDownloadUrl(url: string): string {
  const id = driveFileId(url);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : url;
}

/** Every photo address of a listing, main photos and colours'. */
export const photosOf = (listing: Listing): string[] => [...new Set([...listing.gallery, ...listing.colours.flatMap((c: ListingColour) => c.images)])];

/** The listing with each photo address replaced by where it was stored;
 *  an address that could not be fetched is dropped. */
export function withStoredPhotos(listing: Listing, stored: Map<string, string | null>): Listing {
  const swap = (list: string[]) => list.map((u) => (stored.has(u) ? stored.get(u) : u)).filter((u): u is string => !!u);
  return {
    ...listing,
    gallery: swap(listing.gallery),
    colours: listing.colours.map((c) => ({ ...c, images: swap(c.images) })),
  };
}
