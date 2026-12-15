import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { ApiError, apiFetch } from '../../lib/api-client';

/* The item code of a product: one box per colour (or one for the whole
   product), typed like the barcode. Each code is the SAP item code; the SAP
   sheet then sets that colour's price and stock. A change is saved as soon
   as the box is left. */

export interface LinkedCode {
  sapCode: string;
  modelName: string;
  websiteColour: string | null;
  mopInPaise: number;
  mrpInPaise: number;
  stock: number;
}

const INPUT =
  'h-10 w-full rounded-xl border bg-white px-3.5 font-mono text-sm uppercase text-[#061A40] outline-none transition-colors placeholder:font-sans placeholder:normal-case placeholder:text-[#9CA3AF] hover:border-[#C7D2FE] focus:border-[#3D4FE0]';
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;

interface Place {
  colour: string | null;
  label: string;
  hex?: string;
}

function CodeRow({
  slug,
  place,
  code,
  extra,
  onChanged,
}: {
  slug: string;
  place: Place;
  code: LinkedCode | undefined;
  /** More codes on the same colour (the sheet listed it twice). */
  extra: LinkedCode[];
  onChanged: () => void;
}) {
  const [value, setValue] = useState(code?.sapCode ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');

  // Show the code on file when it changes from outside (after a save).
  useEffect(() => setValue(code?.sapCode ?? ''), [code?.sapCode]);

  async function removeExtra(sapCode: string) {
    setError('');
    try {
      await apiFetch('/admin/sap-import/link', { method: 'POST', body: { sapCode, productId: null, colour: null } });
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove the item code. Please try again.');
    }
  }

  async function save() {
    const typed = value.trim().toUpperCase();
    if (typed === (code?.sapCode ?? '')) {
      setValue(typed);
      return;
    }
    setState('saving');
    setError('');
    try {
      await apiFetch('/admin/sap-import/set-code', { method: 'POST', body: { productId: slug, colour: place.colour, sapCode: typed } });
      setState('saved');
      setTimeout(() => setState('idle'), 1800);
      onChanged();
    } catch (err) {
      setState('idle');
      setError(err instanceof ApiError ? err.message : 'Could not save the item code. Please try again.');
    }
  }

  return (
    <li className="grid gap-x-4 gap-y-1.5 px-4 py-3 sm:grid-cols-[10rem_minmax(0,14rem)_minmax(0,1fr)] sm:items-center">
      <span className="flex items-center gap-2 text-sm font-medium text-[#061A40]">
        {place.hex && <span className="h-4 w-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: place.hex }} aria-hidden="true" />}
        {place.label}
      </span>
      <div className="relative">
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          onBlur={() => void save()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              (e.target as HTMLInputElement).blur();
            }
          }}
          maxLength={60}
          placeholder="e.g. I1021567"
          aria-label={`Item code${place.colour ? ` for ${place.label}` : ''}`}
          aria-invalid={!!error}
          className={`${INPUT} pr-9 ${error ? 'border-red-400' : 'border-[#E5E7EB]'}`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
          {state === 'saving' && <Loader2 className="h-4 w-4 animate-spin text-[#6B7280]" />}
          {state === 'saved' && <Check className="h-4 w-4 text-emerald-600" />}
        </span>
      </div>
      <span className="text-xs text-[#6B7280]">
        {code ? (
          <>
            <span className="font-semibold text-[#061A40]">{rupees(code.mopInPaise)}</span>
            {code.mrpInPaise > code.mopInPaise && <> · MRP {rupees(code.mrpInPaise)}</>} ·{' '}
            {code.stock > 0 ? <span className="text-emerald-700">{code.stock} in stock</span> : <span className="text-red-600">Out of stock</span>}
          </>
        ) : (
          'No item code: price and stock are set by hand below.'
        )}
      </span>
      {extra.map((x) => (
        <p key={x.sapCode} className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B7280] sm:col-span-3 sm:col-start-2">
          Also uses item code <span className="font-mono font-semibold text-[#061A40]">{x.sapCode}</span>
          ({rupees(x.mopInPaise)} · {x.stock} in stock)
          <button type="button" onClick={() => void removeExtra(x.sapCode)} className="font-semibold text-red-600 hover:underline">
            Remove
          </button>
        </p>
      ))}
      {error && <p className="text-xs font-medium text-red-600 sm:col-span-3">{error}</p>}
    </li>
  );
}

export default function ItemCodes({
  slug,
  colours,
  codes,
  onChanged,
}: {
  /** Null for a product not saved yet. */
  slug: string | null;
  colours: { key: string; name: string; hex?: string }[];
  codes: LinkedCode[];
  onChanged: () => void;
}) {
  if (!slug) {
    return <p className="rounded-xl bg-[#F5F8FC] px-3.5 py-3 text-xs text-[#6B7280]">Save the product first, then type its item code here.</p>;
  }

  const saved = colours.filter((c) => c.name.trim());
  const places: Place[] = saved.length ? saved.map((c) => ({ colour: c.key, label: c.name, hex: c.hex })) : [{ colour: null, label: 'Item code' }];
  // A code for the whole product on a product that has colours (set up
  // before the colours were added) still shows, so it can be cleared.
  if (saved.length && codes.some((c) => c.websiteColour === null)) places.push({ colour: null, label: 'Whole product' });

  return (
    <ul className="divide-y divide-[#EEF0F6] rounded-xl border border-[#E5E7EB]">
      {places.map((place) => {
        const here = codes.filter((c) => c.websiteColour === place.colour);
        return (
          <CodeRow key={place.colour ?? '-'} slug={slug} place={place} code={here[0]} extra={here.slice(1)} onChanged={onChanged} />
        );
      })}
    </ul>
  );
}
