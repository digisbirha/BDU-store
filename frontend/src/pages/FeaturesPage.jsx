import { Link } from 'react-router-dom';
import SharedHeader from '../components/SharedHeader';
import AnimatedCounter from '../components/AnimatedCounter';
import NewsletterSignup from '../components/NewsletterSignup';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Building2, CheckCircle2, ClipboardCheck, ClipboardList, Package, PackageCheck, Settings, ShieldCheck, UserRound } from 'lucide-react';
import api from '../services/api';
import bduLogo from '../assets/logo.png';

const FeaturesPage = () => {
  const [systemStatus, setSystemStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    api.get('/health')
      .then((response) => {
        if (active) setSystemStatus(response.data.status === 'ok' ? 'connected' : 'degraded');
      })
      .catch(() => {
        if (active) setSystemStatus('offline');
      });

    return () => { active = false; };
  }, []);

  const statusLabel = systemStatus === 'checking'
    ? 'Checking API'
    : systemStatus === 'connected'
      ? 'API connected'
      : systemStatus === 'degraded'
        ? 'Database degraded'
        : 'API unavailable';
    const statusTone = {
      checking: 'border-sky-200 bg-sky-50 text-sky-800',
      connected: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      degraded: 'border-amber-200 bg-amber-50 text-amber-800',
      offline: 'border-red-200 bg-red-50 text-red-700',
    }[systemStatus];
    const statusIndicator = {
      checking: 'bg-sky-500',
      connected: 'bg-emerald-500',
      degraded: 'bg-amber-500',
      offline: 'bg-red-500',
    }[systemStatus];

  const featureGroups = [
    {
      title: 'Request orchestration',
        icon: ClipboardList,
        iconTone: 'bg-blue-50 text-blue-700',
      items: [
        'Material request creation with quantity, purpose, and delivery details',
        'Live status updates and approval traceability',
        'Clear requester dashboard with actionable follow-up tasks',
      ],
    },
    {
      title: 'Approval intelligence',
      icon: ShieldCheck,
      iconTone: 'bg-emerald-50 text-emerald-700',
      items: [
        'Controlled review by Head and Property Administrator roles',
        'Authorized assignment to the right storekeeper or clerk',
        'Audit-friendly decisions and accountability timeline',
      ],
    },
    {
      title: 'Inventory visibility',
      icon: Package,
      iconTone: 'bg-amber-50 text-amber-700',
      items: [
        'Low-stock monitoring and operational alerts',
        'Issue, return, and adjustment tracking in one workspace',
        'Transparent stock movement with reliable documentation',
      ],
    },
  ];

  const roleCards = [
    { label: 'Requester', icon: ClipboardList, text: 'Create requests and track approvals in real time.' },
    { label: 'Storekeeper', icon: PackageCheck, text: 'Monitor stock availability and issue approved items.' },
    { label: 'Clerk', icon: ClipboardCheck, text: 'Record transactions and document workflow records.' },
    { label: 'Head', icon: UserRound, text: 'Review requests and approve or reject with visibility.' },
    { label: 'Property Admin', icon: Building2, text: 'Authorize stock and assign fulfillment responsibilities.' },
    { label: 'Admin', icon: Settings, text: 'Manage users, roles, settings, and operational control.' },
  ];

  return (
    <div className="public-page min-h-screen bg-white text-slate-900">
      <SharedHeader />

      <section id="features" className="border-b border-slate-200 bg-[#f3f7fb] py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0b4f8a] shadow-sm">
                <Activity size={14} aria-hidden="true" /> Features and capabilities
              </p>
              <h1 className="max-w-2xl text-4xl font-black leading-[1.06] text-[#082c4d] sm:text-5xl lg:text-6xl">
                Every store request, <span className="text-[#0b4f8a]">clear from start to finish.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                From request intake to approval, issuance, and reporting, the platform delivers a cleaner and more accountable workflow for all campus stakeholders.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login" className="inline-flex items-center justify-center rounded-lg bg-[#003366] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-950/15 transition hover:bg-[#0b4f8a]">Open workspace <ArrowRight className="ml-2 h-4 w-4" /></Link>
                <Link to="/contact" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#082c4d] transition hover:border-blue-300 hover:bg-blue-50">Talk to the team</Link>
              </div>

              <div className="mt-8 grid max-w-2xl divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {[
                  { value: 6, suffix: '', label: 'Role-based access groups' },
                  { value: 24, suffix: '/7', label: 'Operational visibility' },
                  { value: 100, suffix: '%', label: 'Traceable workflow steps' },
                ].map((stat) => (
                  <div key={stat.label} className="py-3 first:pl-0 sm:px-4 sm:py-3">
                    <div className="text-2xl font-black text-[#0b4f8a]">
                      <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                    </div>
                    <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0b4f8a]">Workflow control</p>
                  <h2 className="mt-2 text-2xl font-black text-slate-900">Smart system overview</h2>
                </div>
                <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[10px] font-bold ${statusTone}`}>
                  <span className={`h-2 w-2 rounded-full ${statusIndicator}`} />
                  {statusLabel}
                </span>
              </div>

              <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
                {[
                  ['Request intake', 'Create and validate clear requests'],
                  ['Approval check', 'Review decisions with accountability'],
                  ['Authorization', 'Assign and release approved items'],
                  ['Reporting', 'Track the complete operational record'],
                ].map(([title, desc], index) => (
                  <div key={title} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1f1fb] text-xs font-black text-[#0b4f8a]">{index + 1}</div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#082c4d]">{title}</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-600">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-9 max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0b4f8a]">Core capabilities</p>
            <h2 className="mt-2 text-3xl font-black leading-tight text-[#082c4d] sm:text-4xl">One workflow for the work that matters.</h2>
            <p className="mt-3 leading-7 text-slate-600">Coordinate requests, approvals, and inventory with clear ownership at every stage.</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {featureGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
              <article key={group.title} className="rounded-lg border border-slate-200 bg-[#f8fafc] p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${group.iconTone}`}><GroupIcon size={20} /></span>
                  <h3 className="text-base font-extrabold text-[#082c4d]">{group.title}</h3>
                </div>
                <ul className="space-y-3 text-sm leading-6 text-slate-600">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 size={16} className="mt-1 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#f3f7fb] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-9 max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0b4f8a]">Designed for every role</p>
            <h2 className="mt-2 text-3xl font-black leading-tight text-[#082c4d] sm:text-4xl">The right tools for each responsibility.</h2>
            <p className="mt-3 leading-7 text-slate-600">Role-based access gives each team member a focused view and a clear next step.</p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {roleCards.map((role) => (
              <article key={role.label} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#0b4f8a]">
                  <role.icon size={20} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#082c4d]">{role.label}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{role.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#082c4d] py-14 text-white sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#f0d778]">Ready for action</p>
                <h3 className="mt-3 text-3xl font-black leading-tight text-white sm:text-4xl">Operational clarity for faculty, staff, and leadership.</h3>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/login" className="inline-flex items-center justify-center rounded-lg bg-[#d4af37] px-5 py-3 text-sm font-extrabold text-[#082c4d] transition hover:bg-[#f0d778]">Enter dashboard <ArrowRight className="ml-2 h-4 w-4" /></Link>
                <Link to="/contact" className="inline-flex items-center justify-center rounded-lg border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15">Book a demo</Link>
              </div>
          </div>
        </div>
      </section>

      <footer id="contact" className="border-t border-[#d4af37]/40 bg-[#003366] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-blue-200">
                  <img src={bduLogo} alt="Bahir Dar University logo" className="h-full w-full object-cover" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">BDU Smart Store</p>
                  <p className="text-gray-300 text-xs">Management System</p>
                </div>
              </div>
              <p className="text-gray-300 text-sm">Empowering university store operations through smart technology, innovation, and transparency.</p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/" className="text-gray-300 hover:text-[#d4af37]">Home</Link></li>
                <li><Link to="/about" className="text-gray-300 hover:text-[#d4af37]">About Us</Link></li>
                <li><Link to="/features" className="text-gray-300 hover:text-[#d4af37]">Features</Link></li>
                <li><Link to="/how-it-works" className="text-gray-300 hover:text-[#d4af37]">How It Works</Link></li>
                <li><Link to="/contact" className="text-gray-300 hover:text-[#d4af37]">Contact Us</Link></li>
              </ul>
            </div>

            {/* User Roles */}
            <div>
              <h4 className="text-white font-semibold mb-4">User Roles</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Storekeeper</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Clerk</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Property Administrator</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Admin</Link></li>
              </ul>
            </div>

            {/* Contact & Newsletter */}
            <div>
              <h4 className="text-white font-semibold mb-4">Contact Info</h4>
              <ul className="space-y-2 text-sm mb-6 text-gray-300">
                <li>📍 Bahir Dar University, Bahir Dar, Ethiopia</li>
                <li>📞 +251 58 320 9653</li>
                <li>📧 it.support@bdu.edu.et</li>
              </ul>
              <NewsletterSignup darkMode />
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="border-t border-[#d4af37]/30 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-300">
              <p>© 2026 Bahir Dar University Smart Store Management System. All rights reserved.</p>
              <div className="flex gap-6 mt-4 md:mt-0">
                <Link to="/contact" className="hover:text-[#d4af37]">Privacy Policy</Link>
                <Link to="/contact" className="hover:text-[#d4af37]">Terms of Service</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FeaturesPage;
