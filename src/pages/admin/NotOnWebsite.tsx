import { useEffect, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api-client';

/* The item codes in the SAP sheet that no product on the website uses yet:
   for information only. A code goes on the website from the product's own
   page (its Item code box) or from the product sheet's SKU column. */

interface Item {
  sapCode: string;
  modelName: string;
  stock: number;
  mopInPaise: number;
}

const PAGE = 20;
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;

export default function NotOnWebsite({ refreshKey }: { refreshKey: string }) {
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => setPages(1), [search, refreshKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      const query = new URLSearchParams({ linked: 'no', page: '1', pageSize: String(PAGE * pages) });
      if (search.trim().length >= 2) query.set('search', search.trim());
      apiFetch<{ total: number; items: Item[] }>(`/admin/sap-import/items?${query}`)
        .then((page) => {
          setItems(page.items);
          setTotal(page.total);
        })
        .catch(() => setItems([]))
        .finally(() => setLoading(false));
    }, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search, pages, refreshKey]);

  if (items === null) return null;
  if (total === 0 && !search) return null;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_10px_30px_-12px_rgba(6,26,64,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
        <div>
          <h2 className="font-dm-sans text-lg font-bold text-[#061A40]">Item codes not on the website yet</h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            {total.toLocaleString('en-IN')} in the SAP sheet. To put one on the website, type it in the product&apos;s Item code box.
          </p>
        </div>
        <label className="relative block w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code or name"
            aria-label="Search item codes not on the website"
            className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3.5 text-sm text-[#061A40] outline-none placeholder:text-[#9CA3AF] focus:border-[#3D4FE0]"
          />
        </label>
      </div>
      <ul className="max-h-96 divide-y divide-[#EEF0F6] overflow-auto">
        {items.length === 0 && <li className="px-5 py-4 text-sm text-[#6B7280]">No item code matches.</li>}
        {items.map((item) => (
          <li key={item.sapCode} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-sm">
            <span className="w-28 shrink-0 font-mono font-semibold text-[#061A40]">{item.sapCode}</span>
            <span className="min-w-0 flex-1 truncate text-[#374151]">{item.modelName}</span>
            <span className="text-xs tabular-nums text-[#6B7280]">
              {rupees(item.mopInPaise)} · {item.stock > 0 ? `${item.stock} in stock` : 'out of stock'}
            </span>
          </li>
        ))}
      </ul>
      {items.length < total && (
        <button
          type="button"
          onClick={() => setPages((p) => p + 1)}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 border-t border-[#E5E7EB] py-3 text-sm font-semibold text-[#061A40] hover:bg-[#FAFBFE] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Show more
        </button>
      )}
    </section>
  );
}
