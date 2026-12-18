import { Link } from 'react-router-dom';
import SharedHeader from '../components/SharedHeader';
import NewsletterSignup from '../components/NewsletterSignup';
import { useDarkMode } from '../hooks/useDarkMode';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, BarChart3, CheckCircle2, ClipboardCheck, FileText, PackageCheck, PenLine, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import bduLogo from '../assets/logo.png';

const HowItWorks = () => {
  const { darkMode } = useDarkMode();
  const [systemStatus, setSystemStatus] = useState('checking');

  const steps = [
    { id: '01', title: 'Create Request', role: 'Requester', desc: 'Requester selects items, enters quantities and purpose, then submits a material request.', automation: 'Request ID, validation, and status history are recorded.', icon: FileText, tone: 'bg-blue-100 text-blue-700' },
    { id: '02', title: 'Review & Approval', role: 'Head', desc: 'Department Head reviews the request and records an approval or rejection reason.', automation: 'Department scope and valid status transitions are enforced by the server.', icon: CheckCircle2, tone: 'bg-emerald-100 text-emerald-700' },
    { id: '03', title: 'Authorization', role: 'Property Administrator', desc: 'Property Administrator checks availability and authorizes the Head-approved request.', automation: 'Only approved requests can enter authorization and assignment.', icon: ShieldCheck, tone: 'bg-amber-100 text-amber-700' },
    { id: '04', title: 'Clerk Verification', role: 'Clerk', desc: 'Clerk verifies the authorized request before it enters Storekeeper operations.', automation: 'Only verified requests with a Storekeeper assignment can move to issue.', icon: ClipboardCheck, tone: 'bg-cyan-100 text-cyan-800' },
    { id: '05', title: 'Store Operations', role: 'Storekeeper', desc: 'Storekeeper selects the real stock or asset, verifies quantity and condition, and issues it.', automation: 'Stock or asset availability is checked before completion is committed.', icon: PackageCheck, tone: 'bg-orange-100 text-orange-800' },
    { id: '06', title: 'Receipt Confirmation', role: 'Requester', desc: 'Requester confirms that the material or assigned asset was received.', automation: 'Receipt time, recipient, and audit history are stored with the completed request.', icon: PenLine, tone: 'bg-indigo-100 text-indigo-700' },
    { id: '07', title: 'Reports & Alerts', role: 'System', desc: 'The system checks reorder levels and makes current workflow activity available for reports.', automation: 'Low-stock alerts, dashboard data, notifications, and aging signals update from records.', icon: BarChart3, tone: 'bg-sky-100 text-sky-800' },
  ];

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

  const statusLabel = systemStatus === 'checking' ? 'Checking API' : systemStatus === 'connected' ? 'API connected' : systemStatus === 'degraded' ? 'Database degraded' : 'API unavailable';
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

  return (
    <div className={`public-page min-h-screen ${darkMode ? 'bg-[#07111f] text-white' : 'bg-[#f5faff] text-slate-900'}`}>
      <SharedHeader />

      <main className={`${darkMode ? 'bg-[#07111f]' : 'bg-[#f3f7fb]'}`}>
        <section className={`border-b ${darkMode ? 'border-slate-800 bg-[#0b1b2e]' : 'border-slate-200 bg-white'}`}>
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8">
            <div className="max-w-3xl">
              <p className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] ${darkMode ? 'border-blue-300/30 bg-blue-300/10 text-blue-200' : 'border-blue-200 bg-blue-50 text-[#0b4f8a]'}`}>
                <Activity size={14} aria-hidden="true" /> Seven accountable stages
              </p>
              <h1 className={`mt-5 text-4xl font-black leading-[1.06] sm:text-5xl lg:text-6xl ${darkMode ? 'text-white' : 'text-[#082c4d]'}`}>
                From request to receipt, <span className={darkMode ? 'text-[#8dccf2]' : 'text-[#0b4f8a]'}>one clear process.</span>
              </h1>
              <p className={`mt-5 max-w-2xl text-base leading-7 sm:text-lg sm:leading-8 ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>
                Follow how each material or asset request moves through review, authorization, fulfillment, and reporting, with clear ownership at every step.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/features" className="inline-flex items-center rounded-lg bg-[#003366] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0b4f8a]">
                  Explore capabilities <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <Link to="/login" className={`inline-flex items-center rounded-lg border px-5 py-3 text-sm font-bold transition ${darkMode ? 'border-slate-600 text-white hover:bg-white/5' : 'border-slate-300 bg-white text-[#082c4d] hover:border-blue-300 hover:bg-blue-50'}`}>
                  Open workspace
                </Link>
              </div>
            </div>
            <div className={`flex items-center gap-3 rounded-lg border p-4 lg:min-w-56 ${darkMode ? 'border-slate-700 bg-[#0d1f35]' : 'border-slate-200 bg-[#f8fafc]'}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${darkMode ? 'bg-blue-300/10 text-blue-200' : 'bg-blue-100 text-[#0b4f8a]'}`}>
                <Activity size={20} aria-hidden="true" />
              </span>
              <div>
                <p className={`text-[10px] font-extrabold uppercase tracking-[0.14em] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>System status</p>
                <span className={`mt-1 inline-flex items-center gap-2 text-xs font-bold ${statusTone}`} role="status" aria-live="polite">
                  <span className={`h-2 w-2 rounded-full ${statusIndicator}`} />{statusLabel}
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <section aria-label="Workflow stages">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className={`text-xs font-extrabold uppercase tracking-[0.16em] ${darkMode ? 'text-blue-200' : 'text-[#0b4f8a]'}`}>The process</p>
                <h2 className={`mt-1 text-xl font-black ${darkMode ? 'text-white' : 'text-[#082c4d]'}`}>Select a stage to see its controls</h2>
              </div>
              <span className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>7 stages · Request to reporting</span>
            </div>
            <nav className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7" aria-label="Jump to workflow stage">
              {steps.map((step) => {
                const StepIcon = step.icon;
                return (
                  <a
                    key={step.id}
                    href={`#workflow-${step.id}`}
                    className={`group flex min-h-24 flex-col justify-between rounded-lg border p-3 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${darkMode ? 'border-slate-700 bg-[#0d1f35] hover:bg-[#102944]' : 'border-slate-200 bg-white hover:bg-blue-50/50'}`}
                  >
                    <span className="flex items-center justify-between">
                      <span className={`text-[10px] font-extrabold tracking-[0.12em] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>STEP {step.id}</span>
                      <StepIcon size={16} className={darkMode ? 'text-blue-200' : 'text-[#0b4f8a]'} aria-hidden="true" />
                    </span>
                    <span className={`mt-3 text-xs font-extrabold leading-4 ${darkMode ? 'text-white' : 'text-[#082c4d]'}`}>{step.title}</span>
                  </a>
                );
              })}
            </nav>
          </section>

          <section aria-label="Workflow stage details" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {steps.map((step) => {
              const StepIcon = step.icon;
              return (
                <article
                  id={`workflow-${step.id}`}
                  key={step.id}
                  aria-labelledby={`workflow-title-${step.id}`}
                  className={`scroll-mt-24 rounded-lg border p-5 transition hover:-translate-y-0.5 ${darkMode ? 'border-slate-700 bg-[#0d1f35] hover:border-slate-500' : 'border-slate-200 bg-white shadow-sm hover:border-blue-200 hover:shadow-md'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${darkMode ? 'bg-blue-300/10 text-blue-200' : step.tone}`}>
                      <StepIcon size={20} aria-hidden="true" />
                    </div>
                    <span className={`rounded-md px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] ${darkMode ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>Step {step.id}</span>
                  </div>
                  <p className={`mt-4 text-[10px] font-extrabold uppercase tracking-[0.14em] ${darkMode ? 'text-[#f0d778]' : 'text-[#0b4f8a]'}`}>{step.role}</p>
                  <h3 id={`workflow-title-${step.id}`} className={`mt-1 text-lg font-black ${darkMode ? 'text-white' : 'text-[#082c4d]'}`}>{step.title}</h3>
                  <p className={`mt-2 text-sm leading-6 ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>{step.desc}</p>
                  <div className={`mt-4 flex items-start gap-2 rounded-md p-3 text-xs leading-5 ${darkMode ? 'bg-[#07111f] text-[#a7c9e3]' : 'bg-[#f3f7fb] text-slate-600'}`}>
                    <ShieldCheck size={15} className={`mt-0.5 shrink-0 ${darkMode ? 'text-emerald-300' : 'text-emerald-700'}`} aria-hidden="true" />
                    <p><strong className={darkMode ? 'text-white' : 'text-slate-800'}>System control:</strong> {step.automation}</p>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </main>

      <footer id="contact" className="border-t border-[#d4af37]/40 bg-[#003366] py-12 text-white">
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
              <p className="text-gray-300 text-sm">Empowering university store operations through smart technology.</p>
              <div className="flex gap-4 mt-4">
                <a href="https://www.facebook.com/bduethiopia" target="_blank" rel="noreferrer" aria-label="Facebook" className="text-gray-300 hover:text-[#d4af37]">f</a>
                <a href="https://www.twitter.com/bdueduet" target="_blank" rel="noreferrer" aria-label="X" className="text-gray-300 hover:text-[#d4af37]">𝕏</a>
                <a href="https://et.linkedin.com/school/bduethiopia/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="text-gray-300 hover:text-[#d4af37]">in</a>
                <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube" className="text-gray-300 hover:text-[#d4af37]">▶</a>
              </div>
            </div>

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

            <div>
              <h4 className="mb-4 text-sm font-bold text-white">User Roles</h4>
              <ul className="space-y-2 text-sm text-slate-300">
                <li><Link to="/login" className="transition-colors hover:text-[#f0d778]">Requester (User)</Link></li>
                <li><Link to="/login" className="transition-colors hover:text-[#f0d778]">Head</Link></li>
                <li><Link to="/login" className="transition-colors hover:text-[#f0d778]">Property Administrator</Link></li>
                <li><Link to="/login" className="transition-colors hover:text-[#f0d778]">Clerk</Link></li>
                <li><Link to="/login" className="transition-colors hover:text-[#f0d778]">Storekeeper</Link></li>
                <li><Link to="/login" className="transition-colors hover:text-[#f0d778]">Admin</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Contact Info</h4>
              <ul className="space-y-2 text-sm mb-6 text-gray-300">
                <li>📍 Bahir Dar University, Bahir Dar, Ethiopia</li>
                <li>📞 +251 58 320 9653</li>
                <li>📧 it.support@bdu.edu.et</li>
              </ul>
              <NewsletterSignup darkMode={darkMode} />
            </div>
          </div>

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

export default HowItWorks;