import { Link } from 'react-router-dom';
import SharedHeader from '../components/SharedHeader';
import NewsletterSignup from '../components/NewsletterSignup';
import { useEffect, useState } from 'react';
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

  const featureGroups = [
    {
      title: 'Request orchestration',
      accent: 'from-blue-50 to-blue-100',
      items: [
        'Material request creation with quantity, purpose, and delivery details',
        'Live status updates and approval traceability',
        'Clear requester dashboard with actionable follow-up tasks',
      ],
    },
    {
      title: 'Approval intelligence',
      accent: 'from-emerald-50 to-emerald-100',
      items: [
        'Controlled review by Head and Property Administrator roles',
        'Authorized assignment to the right storekeeper or clerk',
        'Audit-friendly decisions and accountability timeline',
      ],
    },
    {
      title: 'Inventory visibility',
      accent: 'from-amber-50 to-amber-100',
      items: [
        'Low-stock monitoring and operational alerts',
        'Issue, return, and adjustment tracking in one workspace',
        'Transparent stock movement with reliable documentation',
      ],
    },
  ];

  const roleCards = [
    { label: 'Requester', icon: '📝', text: 'Create requests and track approvals in real time.' },
    { label: 'Storekeeper', icon: '📦', text: 'Monitor stock availability and issue approved items.' },
    { label: 'Clerk', icon: '📋', text: 'Record transactions and document workflow records.' },
    { label: 'Head', icon: '👤', text: 'Review requests and approve or reject with visibility.' },
    { label: 'Property Admin', icon: '🏢', text: 'Authorize stock and assign fulfillment responsibilities.' },
    { label: 'Admin', icon: '⚙️', text: 'Manage users, roles, settings, and operational control.' },
  ];

  return (
    <div className="public-page min-h-screen bg-white text-slate-900">
      <SharedHeader />

      <section id="features" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Smart operations suite</p>
              <h1 className="text-4xl font-black text-slate-900 md:text-5xl lg:text-6xl">
                A professional system built for <span className="text-[#0b4f8a]">modern university operations</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
                From request intake to approval, issuance, and reporting, the platform delivers a cleaner and more accountable workflow for all campus stakeholders.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login" className="inline-flex items-center justify-center rounded-full bg-[#003366] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#003366]/20 transition hover:bg-[#0b4f8a]">Open workspace</Link>
                <Link to="/contact" className="inline-flex items-center justify-center rounded-full border border-[#d4af37]/60 bg-[#fffaf0] px-6 py-3 text-sm font-semibold text-[#003366] transition hover:border-[#d4af37] hover:bg-[#f8f1d8]">Talk to the team</Link>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  { value: '6', label: 'Role-based access groups' },
                  { value: '24/7', label: 'Operational visibility' },
                  { value: '100%', label: 'Traceable workflow steps' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-2xl font-black text-[#0b4f8a]">{stat.value}</div>
                    <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[30px] border border-[#dfeaf7] bg-gradient-to-br from-[#f5faff] via-white to-[#eef7ff] p-6 shadow-[0_28px_80px_rgba(15,41,65,0.10)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0b4f8a]">Workflow control</p>
                  <h2 className="mt-2 text-2xl font-black text-slate-900">Smart system overview</h2>
                </div>
                <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[10px] font-bold ${systemStatus === 'connected' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-600'}`}>
                  <span className={`h-2 w-2 rounded-full ${systemStatus === 'connected' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                  {statusLabel}
                </span>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {[
                  ['Request intake', 'Create and validate clear requests'],
                  ['Approval check', 'Review decisions with accountability'],
                  ['Authorization', 'Assign and release approved items'],
                  ['Reporting', 'Track the complete operational record'],
                ].map(([title, desc], index) => (
                  <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#e1f1fb] text-[#0b4f8a] font-black">{index + 1}</div>
                    <h3 className="text-sm font-black text-slate-900">{title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-600">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f5faff] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Core capabilities</p>
            <h2 className="mt-3 text-4xl font-black text-slate-900">Everything needed for a reliable campus store workflow</h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {featureGroups.map((group) => (
              <div key={group.title} className={`rounded-[28px] border border-slate-200 bg-gradient-to-br ${group.accent} p-6`}>
                <div className="mb-5 inline-flex rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-700">{group.title}</div>
                <ul className="space-y-3 text-sm leading-7 text-slate-700">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="mt-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Designed for every role</p>
            <h2 className="mt-3 text-4xl font-black text-slate-900">One platform, multiple responsibilities</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {roleCards.map((role) => (
              <div key={role.label} className="rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e1f1fb] text-3xl">{role.icon}</div>
                <h3 className="mt-5 text-xl font-black text-slate-900">{role.label}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{role.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#eef5ef] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[30px] border border-[#d4af37]/30 bg-white p-8 shadow-[0_20px_50px_rgba(50,82,83,0.08)] md:p-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Ready for action</p>
                <h3 className="mt-3 text-3xl font-black text-slate-900 md:text-4xl">Operational clarity for faculty, staff, and leadership.</h3>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/login" className="inline-flex items-center justify-center rounded-full bg-[#003366] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#003366]/15 transition hover:bg-[#0b4f8a]">Enter dashboard</Link>
                <Link to="/contact" className="inline-flex items-center justify-center rounded-full border border-[#d4af37]/60 bg-[#fffaf0] px-6 py-3 text-sm font-semibold text-[#003366] transition hover:border-[#d4af37] hover:bg-[#f8f1d8]">Book a demo</Link>
              </div>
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
