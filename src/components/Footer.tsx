import { Link } from 'react-router-dom';
import { categories, socials } from '../data';
import { SOCIAL_ICONS } from './SocialIcons';

export default function Footer() {
  return (
    <footer className="w-full bg-[#000000] py-14 px-4 sm:px-6 md:px-10 text-white/70 text-sm">
      <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-8">
        <div>
          <h4 className="font-dm-sans text-white font-medium mb-3" style={{ letterSpacing: '-0.02em' }}>Useful Links</h4>
          <ul className="space-y-2">
            <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/careers" className="hover:text-white transition-colors">Careers</Link></li>
            <li><Link to="/investor" className="hover:text-white transition-colors">Investor</Link></li>
            <li><Link to="/about/media" className="hover:text-white transition-colors">Media</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            <li><Link to="/shop" className="hover:text-white transition-colors">Shop</Link></li>
            <li><Link to="/cart" className="hover:text-white transition-colors">Cart</Link></li>
            <li><Link to="/wishlist" className="hover:text-white transition-colors">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-dm-sans text-white font-medium mb-3" style={{ letterSpacing: '-0.02em' }}>Product Categories</h4>
          <ul className="space-y-2">
            {categories.slice(0, 6).map((c) => (
              <li key={c.slug}>
                <Link to={`/shop/${c.slug}`} className="hover:text-white transition-colors">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-dm-sans text-white font-medium mb-3" style={{ letterSpacing: '-0.02em' }}>Help Desk</h4>
          <ul className="space-y-2">
            <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Shipping Policy</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Terms &amp; Conditions</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Cancellation &amp; Refund</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-dm-sans text-white font-medium mb-3" style={{ letterSpacing: '-0.02em' }}>For Online Order</h4>
          <p>+91 7003999192</p>
          <p className="mt-1">Mon to Sat: 10:00 AM – 7:00 PM</p>
          <h4 className="font-dm-sans text-white font-medium mt-5 mb-2" style={{ letterSpacing: '-0.02em' }}>Follow Us</h4>
          {/* One round icon per network; the brand colour fills it on hover. */}
          <div className="flex flex-wrap gap-2">
            {socials.map((s) => {
              const cfg = SOCIAL_ICONS[s.label];
              if (!cfg) return null;
              const Icon = cfg.icon;
              return (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="group relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/15 text-white/70 transition-colors duration-300 hover:border-transparent hover:text-white"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 scale-0 rounded-full transition-transform duration-300 group-hover:scale-100"
                    style={{ background: s.label === 'X' ? '#ffffff' : cfg.fill }}
                  />
                  <Icon
                    className={`relative z-10 h-4 w-4 ${s.label === 'X' ? 'group-hover:text-black' : ''}`}
                    strokeWidth={1.75}
                  />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-12 pt-8 border-t border-white/10 text-center text-xs text-white/50">
        <p className="text-white/80 font-medium">Logica Infoway Limited</p>
        <p>(Formerly: Eastern Logica Infoway Limited)</p>
        <p className="mt-1">Registered Office: 2 Saklat Place, 1st Floor, Kolkata, West Bengal, India – 700072</p>
        <p>Corporate Office: A-78, Okhla Industrial Area, Phase-II, New Delhi – 110020</p>
        <p>Telephone: +91 33 4058 0000 (Kolkata) · +91 11 4362 8116 (New Delhi) · Email: info@logicainfoway.com</p>
        <p>CIN: L30007WB1995PLC073218 · GSTIN: 19AABCE0772B1Z1</p>
      </div>
    </footer>
  );
}
