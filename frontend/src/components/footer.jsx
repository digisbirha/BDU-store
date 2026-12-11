
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import bduLogo from '../assets/logo.png';
import NewsletterSignup from './NewsletterSignup';

const socialLinks = [
  { href: 'https://www.facebook.com/bduethiopia', label: 'Facebook', symbol: 'f' },
  { href: 'https://www.twitter.com/bdueduet', label: 'X', symbol: 'X' },
  { href: 'https://www.instagram.com/bduethiopia/', label: 'Instagram', symbol: '◎' },
  { href: 'https://et.linkedin.com/school/bduethiopia/', label: 'LinkedIn', symbol: 'in' },
  { href: 'https://www.youtube.com/', label: 'YouTube', symbol: '▶' },
];

export default function Footer() {
  return (
    <footer className="shared-public-footer border-t border-[#d4af37]/40 bg-[#003366] py-12 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-blue-200">
                <img src={bduLogo} alt="Bahir Dar University logo" className="h-full w-full object-cover" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">BDU Smart Store</p>
                <p className="text-xs text-gray-300">Management System</p>
              </div>
            </div>
            <p className="text-sm text-gray-300">Empowering university store operations through smart technology.</p>
            <div className="mt-5 flex items-center gap-3">
              {socialLinks.map(({ href, label, symbol }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  title={label}
                  className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/60 text-[#f8f1d8] transition hover:-translate-y-0.5 hover:bg-[#00264d] hover:text-white"
                >
                  <span className="text-sm font-black group-hover:scale-110">{symbol}</span>
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-4 font-semibold text-white">Quick Links</h2>
            <ul className="space-y-2 text-sm text-gray-300">
              <li><Link to="/" className="hover:text-[#d4af37]">Home</Link></li>
              <li><Link to="/about" className="hover:text-[#d4af37]">About Us</Link></li>
              <li><Link to="/features" className="hover:text-[#d4af37]">Features</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#d4af37]">How It Works</Link></li>
              <li><Link to="/contact" className="hover:text-[#d4af37]">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 font-semibold text-white">User Roles</h2>
            <ul className="space-y-2 text-sm text-gray-300">
              <li><Link to="/login" className="inline-flex items-center gap-1 hover:text-[#d4af37]">Storekeeper <ArrowUpRight size={12} /></Link></li>
              <li><Link to="/login" className="inline-flex items-center gap-1 hover:text-[#d4af37]">Clerk <ArrowUpRight size={12} /></Link></li>
              <li><Link to="/login" className="inline-flex items-center gap-1 hover:text-[#d4af37]">Property Administrator <ArrowUpRight size={12} /></Link></li>
              <li><Link to="/login" className="inline-flex items-center gap-1 hover:text-[#d4af37]">Admin <ArrowUpRight size={12} /></Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 font-semibold text-white">Contact Info</h2>
            <ul className="mb-6 space-y-2 text-sm text-gray-300">
              <li>📍 Bahir Dar University, Bahir Dar, Ethiopia</li>
              <li>📞 +251 58 320 9653</li>
              <li>📧 it.support@bdu.edu.et</li>
            </ul>
            <NewsletterSignup darkMode />
          </div>
        </div>

        <div className="border-t border-[#d4af37]/30 pt-8">
          <div className="flex flex-col items-center justify-between gap-4 text-sm text-gray-300 md:flex-row">
            <p>© {new Date().getFullYear()} Bahir Dar University Smart Store Management System. All rights reserved.</p>
            <div className="flex gap-6">
              <Link to="/contact" className="hover:text-[#d4af37]">Privacy Policy</Link>
              <Link to="/contact" className="hover:text-[#d4af37]">Terms of Service</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}