import { Link } from 'react-router-dom';
import SharedHeader from '../components/SharedHeader';
import NewsletterSignup from '../components/NewsletterSignup';
import { useDarkMode } from '../hooks/useDarkMode';
import { useEffect, useState } from 'react';
import api from '../services/api';
import bduLogo from '../assets/logo.png';

const HowItWorks = () => {
  const { darkMode } = useDarkMode();
  const [systemStatus, setSystemStatus] = useState('checking');

  const steps = [
    { id: '01', title: 'Create Request', role: 'Requester', desc: 'Requester selects items, enters quantities and purpose, then submits a material request.', automation: 'Request ID, validation, and status history are recorded.', emoji: '📄', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
    { id: '02', title: 'Review & Approval', role: 'Head', desc: 'Department Head reviews the request and records an approval or rejection reason.', automation: 'Department scope and valid status transitions are enforced by the server.', emoji: '✅', color: 'bg-[#e1f1fb] text-[#0b4f8a] border-[#5aaee8]/40' },
    { id: '03', title: 'Authorization', role: 'Property Administrator', desc: 'Property Administrator checks availability and authorizes the Head-approved request.', automation: 'Only approved requests can enter authorization and assignment.', emoji: '🛡️', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
    { id: '04', title: 'Clerk Verification', role: 'Clerk', desc: 'Clerk verifies the authorized request before it enters Storekeeper operations.', automation: 'Only verified requests with a Storekeeper assignment can move to issue.', emoji: '📝', color: 'bg-teal-500/10 text-teal-500 border-teal-500/20' },
    { id: '05', title: 'Store Operations', role: 'Storekeeper', desc: 'Storekeeper selects the real stock or asset, verifies quantity and condition, and issues it.', automation: 'Stock or asset availability is checked before completion is committed.', emoji: '📦', color: 'bg-[#fffaf0] text-[#8a6b00] border-[#d4af37]/40' },
    { id: '06', title: 'Receipt Confirmation', role: 'Requester', desc: 'Requester confirms that the material or assigned asset was received.', automation: 'Receipt time, recipient, and audit history are stored with the completed request.', emoji: '✍️', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
    { id: '07', title: 'Reports & Alerts', role: 'System', desc: 'The system checks reorder levels and makes current workflow activity available for reports.', automation: 'Low-stock alerts, dashboard data, notifications, and aging signals update from records.', emoji: '📊', color: 'bg-blue-600/10 text-blue-600 border-blue-600/20' },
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

  return (
    <div className={`public-page min-h-screen ${darkMode ? 'bg-[#07111f] text-white' : 'bg-[#f5faff] text-slate-900'}`}>
      <SharedHeader />

      <div className="px-8 py-16">
        <div className="max-w-7xl mx-auto space-y-12">
          
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full border uppercase tracking-wider ${darkMode ? 'bg-[#5aaee8]/15 text-[#8dccf2] border-[#5aaee8]/40' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
              How It Works
            </span>
            <h1 className={`text-3xl md:text-4xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              A Smarter Way to Manage <span className="text-blue-500">University Stores</span>
            </h1>
            <p className={`${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'} text-sm`}>
              One request. Multiple steps. Complete control and end-to-end accountability.
            </p>
            <span className={`inline-flex items-center gap-2 text-xs font-bold ${systemStatus === 'connected' ? 'text-emerald-600' : systemStatus === 'degraded' ? 'text-amber-600' : 'text-slate-500'}`} role="status" aria-live="polite">
              <span className={`h-2 w-2 rounded-full ${systemStatus === 'connected' ? 'bg-emerald-500' : systemStatus === 'degraded' ? 'bg-amber-500' : 'bg-slate-400'}`} />
              {statusLabel}
            </span>
          </div>

          {/* Horizontal Step Ribbon */}
          <div className="how-it-works-step-ribbon grid grid-cols-2 md:grid-cols-6 gap-4">
            {steps.map((s, idx) => (
              <div key={s.id} className="relative group">
                <div className={`p-4 rounded-xl border text-center space-y-2 backdrop-blur-sm transition-transform duration-200 group-hover:-translate-y-1 ${s.color} ${darkMode ? 'border-slate-700' : 'border-blue-100'}`}>
                  <p className={`text-xs font-bold opacity-80 ${darkMode ? 'text-[#8dccf2]' : 'text-slate-700'}`}>STEP {s.id}</p>
                  <p className={`font-semibold text-sm ${darkMode ? 'text-white' : 'text-slate-900'}`}>{s.title}</p>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 ${darkMode ? 'text-[#5aaee8]' : 'text-slate-400'}`}>
                    <span className="text-lg">→</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Step Detailed Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div id={`workflow-${step.id}`} key={step.id} className={`${darkMode ? 'bg-[#0d1f35] border-[#416581] hover:border-[#8dccf2]' : 'bg-white border-blue-100 hover:border-blue-200'} border p-6 rounded-2xl relative overflow-hidden space-y-4 transition-colors`}>
                <span className={`absolute right-4 top-4 text-3xl font-black select-none ${darkMode ? 'text-slate-800' : 'text-blue-100'}`}>
                  {step.id}
                </span>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${step.color} text-2xl`}>
                  {step.emoji}
                </div>
                <h3 className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-slate-900'}`}>{step.title}</h3>
                <p className={`text-xs font-bold uppercase tracking-wide ${darkMode ? 'text-[#f0d778]' : 'text-blue-600'}`}>{step.role}</p>
                <p className={`${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'} text-sm leading-relaxed`}>{step.desc}</p>
                <div className={`${darkMode ? 'bg-[#07111f] text-[#a7c9e3]' : 'bg-slate-50 text-slate-600'} rounded-lg p-3 text-xs leading-5`}><strong className={darkMode ? 'text-white' : 'text-slate-800'}>System control:</strong> {step.automation}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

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
              <h4 className="text-white font-semibold mb-4">User Roles</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Storekeeper</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Clerk</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Property Administrator</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Admin</Link></li>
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