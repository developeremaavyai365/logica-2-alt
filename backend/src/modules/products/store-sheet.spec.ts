import { SheetRow } from '../sap-import/sap-import.types';
import { chipName, locateStoreHeader, planStoreSheet, ramAndStorage, specsFromHighlights, StoreContext, titleCase, withStoredPhotos, driveFileId } from './store-sheet';
import { photosOf } from './store-sheet';

const HEADINGS = [
  'Product ID', 'SKU', 'Category *', 'Brand *', 'Model name *', 'Model number', 'Part number', 'Variant', 'Color', 'Title', 'Status',
  'MRP (₹) *', 'Selling price (₹) *', 'Live Units ', 'In stock', 'EAN / barcode *', 'GST % *', 'HSN code *',
  'Photos * 1 (Front)', 'Photo 2 (Back)', 'Photo 3 (Side)', 'Photo 4 (Diagonal)',
  'Key highlights * 1', 'Key highlights * 2', 'Key highlights * 3', 'Key highlights * 4', 'Key highlights * 5',
  'Description *', "What's in the box *", 'Other specs', 'Warranty summary', 'Warranty period', 'Warranty service type', 'Covered in warranty',
  'Country of origin *', 'Manufacturer details *', 'Packer details', 'Importer details', 'Length (cm)', 'Breadth (cm)', 'Height (cm)', 'Weight (kg)', 'Video link',
];

const PHONE_HIGHLIGHTS = [
  'Display: 6.7-inch (17.01 cm) FHD+ Super AMOLED, 120Hz.',
  'Performance: MediaTek Dimensity 6300 octa-core processor paired with 8GB RAM and 128GB storage.',
  'Cameras: 50MP main rear camera + 8MP ultra-wide, and a 13MP front camera.',
  'Battery: 5000mAh battery with 25W charging.',
  'Software: Android 15 with 6 OS upgrades.',
];

const drive = (id: string) => `https://drive.google.com/file/d/${id}/view?usp=sharing`;

/** One row of the store's sheet, in the heading order above. */
function row(n: number, v: Record<string, unknown>): SheetRow {
  return { rowNumber: n, cells: HEADINGS.map((h) => v[h] ?? null) };
}

const complete = (n: number, item: string, colour: string, ean: string, extra: Record<string, unknown> = {}) =>
  row(n, {
    'Product ID': item,
    SKU: `Mobile Set SAMSUNG A36 5G 8GB 128GB ${colour.toUpperCase()}`,
    'Category *': 'Mobile Phones',
    'Brand *': 'SAMSUNG',
    'Model name *': 'Galaxy A36 5G',
    Variant: '8/128',
    Color: colour,
    Title: `Samsung Galaxy A36 5G (${colour}, 8GB RAM, 128GB Storage)`,
    Status: 'Active',
    'MRP (₹) *': 46999,
    'Selling price (₹) *': 36999,
    'Live Units ': 2,
    'EAN / barcode *': ean,
    'GST % *': 18,
    'HSN code *': '85171300',
    'Photos * 1 (Front)': drive(`front-${item}-abcdefghij`),
    'Photo 2 (Back)': drive(`back-${item}-abcdefghij`),
    'Key highlights * 1': PHONE_HIGHLIGHTS[0],
    'Key highlights * 2': PHONE_HIGHLIGHTS[1],
    'Key highlights * 3': PHONE_HIGHLIGHTS[2],
    'Key highlights * 4': PHONE_HIGHLIGHTS[3],
    'Key highlights * 5': PHONE_HIGHLIGHTS[4],
    'Description *': 'A phone.',
    "What's in the box *": 'Handset, cable',
    'Country of origin *': 'India',
    'Manufacturer details *': 'Samsung India Electronics, Noida',
    ...extra,
  });

const ctx = (over: Partial<StoreContext> = {}): StoreContext => ({
  categories: [
    { slug: 'mobile-phones', name: 'Mobile Phones' },
    { slug: 'tablets', name: 'Tablets' },
  ],
  brands: ['Samsung', 'Apple', 'realme'],
  existing: new Map(),
  barcodeOwners: new Map(),
  titleFormats: [],
  linkedCodes: new Map(),
  ...over,
});

const plan = (rows: SheetRow[], c = ctx()) => {
  const all = [{ rowNumber: 1, cells: HEADINGS }, ...rows];
  const header = locateStoreHeader(all)!;
  return planStoreSheet(all.slice(header.index + 1), header, c);
};

describe('the store product sheet', () => {
  it('is recognised by its SKU and Color columns, photos and highlights in order', () => {
    const header = locateStoreHeader([{ rowNumber: 1, cells: HEADINGS }])!;
    expect(header).not.toBeNull();
    expect(header.photoColumns).toHaveLength(4);
    expect(header.highlightColumns).toHaveLength(5);
    expect(header.columns.itemCode).toBe(0);
    expect(locateStoreHeader([{ rowNumber: 1, cells: ['Product ID', 'Title', 'MRP'] }])).toBeNull();
  });

  it('makes one product of the colours of a model, each colour linked to its item number', () => {
    const p = plan([complete(2, 'I1', 'Awesome Lavender', '8806097678335'), complete(3, 'I2', 'Light Green', '8806097678342')]);
    expect(p.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(p.toCreate).toHaveLength(1);
    const { listing } = p.toCreate[0];
    expect(listing.colours.map((c) => [c.key, c.name, c.ean])).toEqual([
      ['awesome-lavender', 'Awesome Lavender', '8806097678335'],
      ['light-green', 'Light Green', '8806097678342'],
    ]);
    expect(listing.colours[0].images).toHaveLength(2);
    expect(listing.status).toBe('ACTIVE');
    expect(listing.brandName).toBe('Samsung');
    expect(listing.name).toContain('Galaxy A36 5G');
    expect(p.createLinks[0].map((l) => [l.sapCode, l.colourKey, l.mopInPaise, l.mrpInPaise, l.stock])).toEqual([
      ['I1', 'awesome-lavender', 36_999_00, 46_999_00, 2],
      ['I2', 'light-green', 36_999_00, 46_999_00, 2],
    ]);
  });

  it('reads the specs a phone needs from the variant and highlights', () => {
    const { listing } = plan([complete(2, 'I1', 'Black', '8806097678335')]).toCreate[0];
    const spec = Object.fromEntries(listing.specs.map((s) => [s.label, s.value]));
    expect(spec).toMatchObject({
      RAM: '8 GB',
      'Internal Storage': '128 GB',
      'Operating System': 'Android',
      'Operating System Version Name': 'Android 15',
      Processor: 'Dimensity 6300',
      'Display Size': '17.01 cm (6.7 inch)',
      'Primary Camera': '50 MP + 8 MP',
      'Secondary Camera': '13 MP',
      'Battery Capacity': '5000 mAh',
    });
  });

  it('reads a spec the highlights leave out from the description', () => {
    const { listing } = plan([
      complete(2, 'I1', 'Black', '8806097678335', {
        'Key highlights * 1': 'Awesome Display and Design - Infinity-O Super AMOLED display with slimmer bezels.',
        'Key highlights * 2': 'Awesome Performance - powered by the latest 4nm Snapdragon processor with UFS 3.1 storage.',
        'Key highlights * 4': 'Charging: 25W fast charging.',
        'Description *': 'A vibrant 6.7-inch Super AMOLED 120Hz display, a 4nm Snapdragon processor (Snapdragon 6 Gen 3) and a 5000mAh battery.',
      }),
    ]).toCreate[0];
    const spec = Object.fromEntries(listing.specs.map((s) => [s.label, s.value]));
    expect(spec).toMatchObject({ 'Display Size': '6.7 inch', Processor: 'Snapdragon 6 Gen 3', 'Battery Capacity': '5000 mAh' });
    expect(listing.status).toBe('ACTIVE');
  });

  it('puts a complete listing live when its text never gives one spec, and says so', () => {
    const p = plan([
      complete(2, 'I1', 'Black', '8806097678335', {
        'Key highlights * 4': 'Charging: USB-C and MagSafe.',
        'Description *': 'A phone with a 6.7-inch display.',
      }),
    ]);
    expect(p.toCreate[0].listing.status).toBe('ACTIVE');
    expect(p.toCreate[0].listing.specs.some((s) => s.label === 'Battery Capacity')).toBe(false);
    expect(p.issues.some((i) => i.severity === 'warning' && /never gives the Battery Capacity/.test(i.message))).toBe(true);
  });

  it('adds a half-filled row as Not live yet, titled from its stock description', () => {
    const p = plan([row(2, { 'Product ID': 'I1022284', SKU: 'Mobile Set REDMI 15C 5G  8GB 128GB MOONLIGHT BLUE', 'Brand *': 'REDMI', 'Selling price (₹) *': 22499, 'Live Units ': 1 })]);
    expect(p.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const { listing } = p.toCreate[0];
    expect(listing.status).toBe('DRAFT');
    expect(listing.categorySlug).toBe('mobile-phones');
    expect(listing.name).toBe('Redmi 15C 5G 8GB 128GB Moonlight Blue');
    expect(p.createLinks[0][0]).toMatchObject({ sapCode: 'I1022284', mopInPaise: 22_499_00, mrpInPaise: null, colourKey: null });
  });

  it('keeps a product off the shop, with the reason, when something it needs is missing', () => {
    const p = plan([complete(2, 'I1', 'Black', '8806097678335', { 'Photos * 1 (Front)': null, 'Photo 2 (Back)': null })]);
    expect(p.toCreate[0].listing.status).toBe('DRAFT');
    expect(p.issues.some((i) => /Not live yet: .*photo/i.test(i.message))).toBe(true);
  });

  it('refuses a selling price above the MRP, and the same item number twice', () => {
    const p = plan([complete(2, 'I1', 'Black', '8806097678335', { 'Selling price (₹) *': 50000 }), complete(3, 'I1', 'Blue', '8806097678342', { 'Model name *': 'Galaxy A56 5G' })]);
    const errors = p.issues.filter((i) => i.severity === 'error').map((i) => i.message);
    expect(errors.some((m) => /selling price is above the MRP/.test(m))).toBe(true);
    expect(errors.some((m) => /I1 is also on row 2/.test(m))).toBe(true);
  });

  it('updates the product its item numbers are already linked to, instead of adding another', () => {
    const first = plan([complete(2, 'I1', 'Black', '8806097678335')]).toCreate[0].listing;
    const p = plan([complete(2, 'I1', 'Black', '8806097678335', { 'Selling price (₹) *': 35999 })], ctx({
      existing: new Map([['galaxy-a36', { slug: 'galaxy-a36', listing: { ...first, gallery: ['/stored/front.webp'] }, linkedToSap: true }]]),
      linkedCodes: new Map([['i1', 'galaxy-a36']]),
      barcodeOwners: new Map([['8806097678335', { slug: 'galaxy-a36', name: first.name }]]),
    }));
    expect(p.toCreate).toHaveLength(0);
    expect(p.toUpdate[0].slug).toBe('galaxy-a36');
    // Photos already stored stay; the Drive links are not fetched again.
    expect(p.toUpdate[0].listing.gallery).toEqual(['/stored/front.webp']);
    expect(p.updateLinks[0][0].mopInPaise).toBe(35_999_00);
  });

  it('turns a wrong HSN into a warning, and takes the brand from the stock description when it is blank', () => {
    const p = plan([complete(2, 'I1', 'Black', '8806097678335', { 'HSN code *': '851271300', 'Brand *': null })]);
    expect(p.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(p.issues.some((i) => /HSN code "851271300"/.test(i.message))).toBe(true);
    expect(p.toCreate[0].listing.brandName).toBe('Samsung');
    expect(p.toCreate[0].listing.hsnCode).toBeNull();
  });
});

describe('reading specs from words', () => {
  it('names the chip', () => {
    expect(chipName('Powered by the MediaTek Dimensity 6300 octa-core 5G processor')).toBe('Dimensity 6300');
    expect(chipName('MediaTek Dimensity 7300-Max 5G Processor: Paired with 8GB RAM')).toBe('Dimensity 7300-Max');
    expect(chipName('Snapdragon 8 Elite for Galaxy, 12GB RAM')).toBe('Snapdragon 8 Elite');
    expect(chipName('Qualcomm Snapdragon 6 Gen 3 octa-core')).toBe('Snapdragon 6 Gen 3');
    expect(chipName('A16 Bionic chip (6-core CPU)')).toBe('A16 Bionic');
    expect(chipName('Powered by an Octa-core T8300 5G processor')).toBe('T8300');
    expect(chipName('Exynos 1480 with 8GB')).toBe('Exynos 1480');
    expect(chipName('no chip here')).toBeNull();
    expect(chipName('Apple A18 chip with 6-core CPU')).toBe('A18');
    expect(chipName('A19 Pro chip')).toBe('A19 Pro');
    expect(chipName('The Samsung Galaxy Tab A11+ Wi-Fi in Gray')).toBeNull();
    expect(chipName('a 4nm Snapdragon processor (Snapdragon 6 Gen 3)')).toBe('Snapdragon 6 Gen 3');
  });

  it('reads RAM and storage from the variant or the stock description', () => {
    expect(ramAndStorage('8/128', '')).toEqual({ ram: '8 GB', storage: '128 GB' });
    expect(ramAndStorage('4GB/ 64GB', '')).toEqual({ ram: '4 GB', storage: '64 GB' });
    expect(ramAndStorage('128', '')).toEqual({ ram: null, storage: '128 GB' });
    expect(ramAndStorage('', 'Mobile Set VIVO Y21 5G 6GB 128GB GOLD')).toEqual({ ram: '6 GB', storage: '128 GB' });
  });

  it('tells the front camera from the rear, and gives an iPhone its playback time', () => {
    const s = specsFromHighlights('Apple', [
      'Cameras: Dual rear system with a 48MP Main camera and 12MP Ultra Wide camera, plus a 12MP TrueDepth front camera.',
      'Battery: Delivers up to 26 hours of video playback.',
      'Performance & Storage: A16 Bionic chip with 6 GB RAM and 128 GB storage.',
    ]);
    expect(s.primaryCamera).toBe('48 MP + 12 MP');
    expect(s.secondaryCamera).toBe('12 MP');
    expect(s.batteryCapacity).toBe('Up to 26 hours video playback');
    expect(s.os).toBe('iOS');
    expect(s.ram).toBe('6 GB');
  });

  it('reads the camera from the heading when only the heading gives it', () => {
    const s = specsFromHighlights('Motorola', ['50MP AI Rear Camera: Capture detailed photos with enhanced clarity and vibrant colors']);
    expect(s.primaryCamera).toBe('50 MP');
  });

  it('does not take a front camera from the next sentence', () => {
    const s = specsFromHighlights('Samsung', [
      'Awesome Camera - Triple camera setup includes 50MP main camera with OIS. It is paired with 5MP ultra wide angle lens and 2MP macro lens for detailed shots. The Front Camera supports Super HDR video.',
    ]);
    expect(s.primaryCamera).toBe('50 MP + 5 MP + 2 MP');
    expect(s.secondaryCamera).toBeNull();
    const d = specsFromHighlights('Samsung', ['Capture close-ups with the 50MP main camera, 5MP ultra-wide camera, and 2MP macro lens, or snap clear selfies on the 12MP front camera.']);
    expect(d.primaryCamera).toBe('50 MP + 5 MP + 2 MP');
    expect(d.secondaryCamera).toBe('12 MP');
  });

  it('gives the cores and speed when the chip is not named', () => {
    const s = specsFromHighlights('Redmi', ['Everyday Performance & Storage: Powered by an octa-core processor (up to 1.8 GHz) paired with 3 GB RAM.']);
    expect(s.processor).toBe('Octa-core, up to 1.8 GHz');
  });

  it('writes SAP capitals as a shop does', () => {
    expect(titleCase('APPLE IPHONE 17 MG6L4HN/A 256GB MIST BLUE')).toBe('Apple iPhone 17 MG6L4HN/A 256GB Mist Blue');
    expect(titleCase('TITAN (BLUE)')).toBe('Titan (Blue)');
  });
});

describe('photos from Google Drive', () => {
  it('finds the file id of a Drive link, and nothing else', () => {
    expect(driveFileId('https://drive.google.com/file/d/1voc-ldDabc123XYZ/view?usp=sharing')).toBe('1voc-ldDabc123XYZ');
    expect(driveFileId('https://drive.google.com/open?id=1voc-ldDabc123XYZ')).toBe('1voc-ldDabc123XYZ');
    expect(driveFileId('https://example.com/photo.jpg')).toBeNull();
  });

  it('swaps each photo for where it was stored, dropping one that could not be fetched', () => {
    const { listing } = plan([complete(2, 'I1', 'Black', '8806097678335')]).toCreate[0];
    const [front, back] = photosOf(listing);
    const swapped = withStoredPhotos(listing, new Map([[front, '/uploads/front.webp'], [back, null]]));
    expect(swapped.colours[0].images).toEqual(['/uploads/front.webp']);
    expect(swapped.gallery).toEqual(['/uploads/front.webp']);
  });
});
