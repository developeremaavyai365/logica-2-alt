import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/** Full-screen photo viewer: arrows, thumbnails, and the keyboard
 *  (left / right / Escape). */
function Viewer({ images, alt, start, onClose }: { images: string[]; alt: string; start: number; onClose: () => void }) {
  const [at, setAt] = useState(start);
  const step = (by: number) => setAt((i) => (i + by + images.length) % images.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setAt((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setAt((i) => (i - 1 + images.length) % images.length);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [images.length, onClose]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${alt}: photos`} className="fixed inset-0 z-[100] flex flex-col bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-shop-line px-4 py-3 sm:px-6">
        <p className="min-w-0 truncate text-sm font-medium text-shop-ink">{alt}</p>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-xs tabular-nums text-shop-ink/50">
            {at + 1} / {images.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photos"
            autoFocus
            className="flex h-10 w-10 items-center justify-center rounded-full border border-shop-line text-shop-ink transition-colors hover:border-shop-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center bg-shop-canvas p-6 sm:p-12">
        <img key={images[at]} src={images[at]} alt={`${alt}, photo ${at + 1}`} className="h-full w-full object-contain mix-blend-multiply" />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-shop-line bg-white text-shop-ink shadow-sm transition-colors hover:border-shop-ink sm:left-6"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-shop-line bg-white text-shop-ink shadow-sm transition-colors hover:border-shop-ink sm:right-6"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto border-t border-shop-line p-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setAt(i)}
              aria-label={`Photo ${i + 1}`}
              aria-current={at === i}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-shop-canvas transition-colors ${
                at === i ? 'border-shop-ink' : 'border-transparent hover:border-shop-line'
              }`}
            >
              <img src={src} alt="" className="h-full w-full object-contain p-1.5 mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

/** The product photos as other shops show them: one large photo with
 *  arrows to step through the angles, and the angles as thumbnails below.
 *  A swipe changes the photo on a phone; a click opens it full screen.
 *  `corner` (wishlist, share) sits on the large photo. */
export default function ProductGallery({
  images,
  alt,
  productId,
  corner,
}: {
  images: string[];
  alt: string;
  productId: string;
  corner?: ReactNode;
}) {
  const [at, setAt] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const close = useCallback(() => setViewing(null), []);
  const swipe = useRef<number | null>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const count = images.length;
  const go = (i: number) => setAt((i + count) % count);

  // Keep the chosen thumbnail in view in a long strip.
  useEffect(() => {
    const el = thumbs.current?.children[at] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [at]);

  const arrow = 'absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-shop-line bg-white/90 text-shop-ink shadow-sm backdrop-blur-sm transition-colors hover:border-shop-ink disabled:opacity-0';

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setViewing(at)}
          onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (swipe.current === null) return;
            const moved = e.changedTouches[0].clientX - swipe.current;
            swipe.current = null;
            if (Math.abs(moved) > 40 && count > 1) go(at + (moved < 0 ? 1 : -1));
          }}
          aria-label={`Open photo ${at + 1} of ${count} full screen`}
          className="group flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-shop-canvas p-4 sm:p-6"
        >
          <motion.img
            key={images[at]}
            layoutId={at === 0 ? `product-photo-${productId}` : undefined}
            src={images[at]}
            alt={at === 0 ? alt : `${alt}, photo ${at + 1}`}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(at - 1)} aria-label="Previous photo" className={`${arrow} left-3`}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => go(at + 1)} aria-label="Next photo" className={`${arrow} right-3`}>
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-2.5 py-1 text-xs tabular-nums text-shop-ink/70 shadow-sm">
              {at + 1} / {count}
            </span>
          </>
        )}
        {corner && <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">{corner}</div>}
      </div>

      {count > 1 && (
        <div ref={thumbs} className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setAt(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={at === i}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-shop-canvas transition-colors sm:h-20 sm:w-20 ${
                at === i ? 'border-shop-ink' : 'border-transparent hover:border-shop-line'
              }`}
            >
              <img src={src} alt="" loading="lazy" className="h-full w-full object-contain p-1.5 mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}

      {viewing !== null && <Viewer images={images} alt={alt} start={viewing} onClose={close} />}
    </>
  );
}
