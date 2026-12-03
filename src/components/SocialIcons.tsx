import type { ComponentType, CSSProperties } from 'react';
import { Facebook, Instagram, Linkedin, Youtube, type LucideIcon } from 'lucide-react';

/* The icon and brand colour of each social network the company is on, used
   by the footer and the Contact page's "Follow us". Keyed by the label in
   `socials` (data.ts). */

/** The X (formerly Twitter) logo, which the icon set does not have. */
function XLogo({ className, style }: { className?: string; style?: CSSProperties; strokeWidth?: number | string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} style={style} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export type SocialIcon = LucideIcon | ComponentType<{ className?: string; style?: CSSProperties; strokeWidth?: number | string }>;

export const SOCIAL_ICONS: Record<string, { icon: SocialIcon; fill: string }> = {
  Facebook: { icon: Facebook, fill: '#1877f2' },
  Instagram: { icon: Instagram, fill: '#d6249f' },
  LinkedIn: { icon: Linkedin, fill: '#0a66c2' },
  X: { icon: XLogo, fill: '#000000' },
  YouTube: { icon: Youtube, fill: '#ff0000' },
};
