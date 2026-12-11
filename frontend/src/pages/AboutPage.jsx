import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import SharedHeader from '../components/SharedHeader';
import api from '../services/api';
import { useLanguage } from '../hooks/useLanguage';
import bduLogo from '../assets/logo.png';
import teamPhoto from '../assets/digis.jpg';

const AboutPage = () => {
  const { language, translate } = useLanguage();
  const [videoOpen, setVideoOpen] = useState(false);
  const [teamExpanded, setTeamExpanded] = useState(false);
  const [contactCopied, setContactCopied] = useState('');
  const [teamMessage, setTeamMessage] = useState({ name: '', email: '', subject: '', message: '' });
  const [teamMessageStatus, setTeamMessageStatus] = useState({ type: '', text: '', reference: '' });
  const [teamMessageSending, setTeamMessageSending] = useState(false);
  const [aiNarrationActive, setAiNarrationActive] = useState(false);
  const [activeInsight, setActiveInsight] = useState(0);
  const [systemStatus, setSystemStatus] = useState('checking');
  const smartInsights = [
    {
      label: 'AI-assisted decisions',
      title: 'See the next best action',
      description: 'Smart signals help teams prioritize approvals, stock alerts, and fulfilment without losing human control.',
      icon: BrainCircuit,
      color: 'text-blue-600 bg-blue-100',
    },
    {
      label: 'Live intelligence',
      title: 'Know what needs attention',
      description: 'Real-time activity, inventory levels, and request status come together in one operational view.',
      icon: Activity,
      color: 'text-[#0b4f8a] bg-[#e1f1fb]',
    },
    {
      label: 'Trusted automation',
      title: 'Move faster with control',
      description: 'Role-based workflows and audit trails keep every smart recommendation accountable and visible.',
      icon: ShieldCheck,
      color: 'text-amber-600 bg-amber-100',
    },
  ];
  const currentInsight = smartInsights[activeInsight];
  const CurrentInsightIcon = currentInsight.icon;
  const teamMembers = [
    { role: 'Product direction', description: 'Keeps the university workflow, user needs, and delivery priorities aligned.' },
    { role: 'Solution architecture', description: 'Shapes a dependable platform for requests, approvals, inventory, and reporting.' },
    { role: 'Engineering and delivery', description: 'Builds accessible experiences and reliable services for day-to-day store operations.' },
  ];
  const teamEmail = 'digisbirhan21@gmail.com';
  const teamPhone = '+251960886793';
  const copyTeamContact = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setContactCopied(label);
      window.setTimeout(() => setContactCopied(''), 1800);
    } catch {
      setContactCopied(' unavailable');
    }
  };
  const sendTeamMessage = async (event) => {
    event.preventDefault();
    setTeamMessageSending(true);
    setTeamMessageStatus({ type: '', text: '', reference: '' });
    try {
      const response = await api.post('/support', { ...teamMessage, source: 'Contact', priority: 'Normal' });
      setTeamMessageStatus({
        type: 'success',
        text: response.data?.message || 'Your message was delivered to the BDU Smart Store support queue.',
        reference: response.data?.data?.id || '',
      });
      setTeamMessage({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setTeamMessageStatus({ type: 'error', text: error.response?.data?.message || 'The message could not be delivered. Please try again.', reference: '' });
    } finally {
      setTeamMessageSending(false);
    }
  };

  useEffect(() => {
    if (!videoOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setVideoOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [videoOpen]);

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

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const aiNarration = language === 'am'
    ? `የBDU Smart Store ስርዓት የሚያገለግለውን የባህር ዳር ዩኒቨርሲቲ ግቢ እየተመለከቱ ነው። ብልህ መመሪያው ትኩረቱን በ${translate(currentInsight.title)} ላይ ያደርጋል። ይህ በAI የታገዘ መድረክ ጥያቄዎችን፣ ማጽደቆችን፣ የክምችት ብልህ አስተዳደርንና ግልጽ ሪፖርትን ያቀናጃል።`
    : `You are viewing Bahir Dar University, the campus environment served by the BDU Smart Store Management System. Smart guidance is focused on ${currentInsight.title.toLowerCase()}. This AI-assisted platform connects requests, approvals, inventory intelligence, and transparent reporting so university teams can make better decisions faster.`;

  const toggleAiNarration = () => {
    if (!window.speechSynthesis) return;

    if (aiNarrationActive) {
      window.speechSynthesis.cancel();
      setAiNarrationActive(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(aiNarration);
    utterance.lang = language === 'am' ? 'am-ET' : 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1.02;
    utterance.onend = () => setAiNarrationActive(false);
    utterance.onerror = () => setAiNarrationActive(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setAiNarrationActive(true);
  };

  return (
    <div className="public-page min-h-screen bg-white text-slate-900">
      <SharedHeader />

      {/* About Hero Section */}
      <section id="about" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-6">
              <p className="text-blue-600 font-semibold uppercase text-sm tracking-wide">About Us</p>
              <h1 className="text-4xl lg:text-5xl font-bold text-gray-900">
                Empowering University <br />
                Store Operations with <br />
                <span className="text-blue-600">Smart Technology</span>
              </h1>
              <p className="text-gray-600 text-lg leading-relaxed">
                The BDU Smart Store Management System is designed to digitize and automate store operations at Bahir Dar University. Our goal is to improve efficiency, accountability, transparency, and resource management across all store activities.
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 font-bold">✓</span>
                  </div>
                  <span className="text-gray-700">Trusted by Bahir Dar University</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 font-bold">📅</span>
                  </div>
                  <span className="text-gray-700">Established for a Smarter Tomorrow</span>
                </div>
              </div>
            </div>

            {/* Right - Smart video overview */}
            <div className="relative">
              <div className="relative h-80 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0e5ae0] to-[#62c7e8] shadow-xl shadow-blue-200/70">
                <img
                  src="https://img.youtube.com/vi/Dfk9YsbCX6E/maxresdefault.jpg"
                  alt="Bahir Dar University campus overview"
                  className="h-full w-full object-cover opacity-90 transition duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#062b4d]/85 via-[#075985]/20 to-transparent" />
                <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/80 px-3 py-1.5 text-xs font-bold text-[#064e7a] backdrop-blur-sm">
                  <BrainCircuit size={14} />
                  AI-powered campus context
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setVideoOpen(true)}
                    className="group flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#0e5ae0] shadow-xl shadow-blue-950/25 transition hover:scale-110 hover:bg-blue-50"
                    aria-label="Watch the BDU Smart Store overview video"
                  >
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <p className="text-lg font-bold text-white">Bahir Dar University</p>
                  <p className="mt-1 text-sm text-blue-50">Watch the overview, then explore how AI-assisted workflows make the Smart Store more responsive.</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-600">
                <Volume2 size={15} className="text-blue-600" />
                Sound is controlled safely by the video player.
              </div>
              <button
                type="button"
                onClick={toggleAiNarration}
                className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition ${
                  aiNarrationActive
                    ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                    : 'border-blue-200 bg-white text-blue-700 hover:border-blue-400 hover:bg-blue-50'
                }`}
                aria-pressed={aiNarrationActive}
              >
                {aiNarrationActive ? <VolumeX size={15} /> : <Volume2 size={15} />}
                {aiNarrationActive ? 'Stop AI image voice' : 'Listen to this image with AI'}
              </button>
              {aiNarrationActive && (
                <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-cyan-700" role="status" aria-live="polite">
                  <span>AI voice is describing the campus image</span>
                  <span className="flex items-end gap-0.5" aria-hidden="true">
                    <span className="h-2 w-1 animate-pulse rounded-full bg-cyan-500" />
                    <span className="h-4 w-1 animate-pulse rounded-full bg-cyan-500 [animation-delay:120ms]" />
                    <span className="h-3 w-1 animate-pulse rounded-full bg-cyan-500 [animation-delay:240ms]" />
                    <span className="h-5 w-1 animate-pulse rounded-full bg-cyan-500 [animation-delay:360ms]" />
                  </span>
                </div>
              )}

              <div className="mt-5 rounded-2xl border border-blue-100 bg-[#f5fbff] p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                    <Sparkles size={14} />
                    Smart Store intelligence
                  </div>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] ${systemStatus === 'connected' ? 'text-emerald-600' : systemStatus === 'degraded' ? 'text-amber-600' : 'text-slate-500'}`}>
                    <span className={`h-2 w-2 rounded-full ${systemStatus === 'connected' ? 'animate-pulse bg-emerald-500' : systemStatus === 'degraded' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                    {systemStatus === 'checking' ? 'Checking API' : systemStatus === 'connected' ? 'API connected' : systemStatus === 'degraded' ? 'Database degraded' : 'API unavailable'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {smartInsights.map((insight, index) => {
                    const InsightIcon = insight.icon;
                    return (
                      <button
                        key={insight.label}
                        type="button"
                        onClick={() => setActiveInsight(index)}
                        className={`rounded-xl border p-2 text-left transition ${
                          activeInsight === index
                            ? 'border-blue-400 bg-white shadow-sm'
                            : 'border-transparent bg-white/60 hover:border-blue-200'
                        }`}
                        aria-pressed={activeInsight === index}
                      >
                        <InsightIcon size={16} className={activeInsight === index ? 'text-blue-600' : 'text-slate-400'} />
                        <span className="mt-2 block text-[10px] font-bold leading-tight text-slate-700">{insight.label}</span>
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentInsight.title}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="mt-3 flex items-start gap-3 rounded-xl bg-white p-3"
                  >
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${currentInsight.color}`}>
                      <CurrentInsightIcon size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{currentInsight.title}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">{currentInsight.description}</p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {videoOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="BDU Smart Store video overview"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setVideoOpen(false);
          }}
        >
          <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white sm:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">BDU Smart Store</p>
                <h2 className="mt-1 text-lg font-bold">Bahir Dar University campus overview</h2>
              </div>
              <button
                type="button"
                onClick={() => setVideoOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-blue-600"
                aria-label="Close video"
              >
                <X size={19} />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                className="h-full w-full"
                src="https://www.youtube-nocookie.com/embed/Dfk9YsbCX6E?rel=0&modestbranding=1"
                title="Bahir Dar University campus overview"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="flex items-center gap-2 px-4 py-3 text-xs text-slate-300 sm:px-6">
              <CheckCircle2 size={15} className="text-emerald-400" />
              Explore the university context behind smarter, more transparent store operations.
            </div>
          </div>
        </div>
      )}

      {/* Mission, Vision, Values */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Mission */}
            <div className="bg-gray-50 p-8 rounded-lg border-l-4 border-blue-600">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <span className="text-blue-600 text-2xl">🎯</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Our Mission</h3>
              <p className="text-gray-600">
                To deliver smart, reliable, and efficient store management solutions that support the university's goals and operations.
              </p>
            </div>

            {/* Vision */}
            <div className="bg-gray-50 p-8 rounded-lg border-l-4 border-blue-500">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <span className="text-blue-600 text-2xl">👁️</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Our Vision</h3>
              <p className="text-gray-600">
                To be a leading model for digital transformation in university store management across Ethiopia.
              </p>
            </div>

            {/* Values */}
            <div className="bg-gray-50 p-8 rounded-lg border-l-4 border-blue-400">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <span className="text-blue-600 text-2xl">💎</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Our Values</h3>
              <ul className="space-y-2 text-gray-600 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span> Transparency
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span> Accountability
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span> Efficiency
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span> Integrity
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span> Innovation
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div className="space-y-6">
              <p className="text-blue-600 font-semibold uppercase text-sm tracking-wide">Why Choose Us</p>
              <h2 className="text-4xl font-bold text-gray-900">
                Built for Efficiency. <br />
                Designed for People.
              </h2>
              <p className="text-gray-600 text-lg">
                We combine role-based access, real-time data, and automation to simplify complex store processes and empower every user.
              </p>
              <Link to="/features" className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition font-semibold">
                Explore Features →
              </Link>
            </div>

            {/* Right - Features Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                { icon: '🔐', title: 'Role-Based Access', desc: 'Secure and tailored access for every user role.' },
                { icon: '⚡', title: 'Real-Time Tracking', desc: 'Live updates on stock, inventory, and transactions.' },
                { icon: '📊', title: 'Smart Reports', desc: 'Powerful insights for better decision making.' },
                { icon: '🎯', title: 'Easy to Use', desc: 'Modern interface designed for everyone.' }
              ].map((feature, idx) => (
                <div key={idx} className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-lg transition">
                  <div className="text-3xl mb-3">{feature.icon}</div>
                  <h4 className="font-semibold text-gray-900 mb-2">{feature.title}</h4>
                  <p className="text-gray-600 text-sm">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="py-16 bg-blue-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { number: '6', label: 'Workflow Actors' },
              { number: '6', label: 'Operational Stages' },
              { number: 'RBAC', label: 'Server-side permissions' },
              { number: systemStatus === 'connected' ? 'LIVE' : '—', label: systemStatus === 'connected' ? 'API connection' : 'API status' }
            ].map((stat, idx) => (
              <div key={idx}>
                <div className="text-4xl md:text-5xl font-bold text-blue-400 mb-2">{stat.number}</div>
                <p className="text-blue-200">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div className="space-y-6">
              <p className="text-blue-600 font-semibold uppercase text-sm tracking-wide">Our Team</p>
              <h2 className="text-4xl font-bold text-gray-900">
                A Dedicated Team <br />
                Behind a <span className="text-blue-600">Smarter System</span>
              </h2>
              <p className="text-gray-600 text-lg">
                Our team of developers, architects, and project staff work together to deliver a reliable and innovative solution for Bahir Dar University.
              </p>
              <button
                type="button"
                onClick={() => setTeamExpanded((expanded) => !expanded)}
                aria-expanded={teamExpanded}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                {teamExpanded ? 'Hide Team Details' : 'Meet The Team'}
                <span aria-hidden="true">{teamExpanded ? '↑' : '→'}</span>
              </button>
            </div>

            {/* Right - Team Photo */}
            <div className="h-80 overflow-hidden rounded-xl border-2 border-blue-200 bg-[#003366] p-2 shadow-lg shadow-[#003366]/15">
              <img
                src={teamPhoto}
                alt="BDU Smart Store team member"
                className="h-full w-full rounded-lg object-contain object-center"
              />
            </div>
          </div>

          {teamExpanded && (
            <div className="mt-10 border-t border-blue-100 pt-8" aria-live="polite">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {teamMembers.map((member) => (
                  <article key={member.role} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">BDU Smart Store</p>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{member.role}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{member.description}</p>
                  </article>
                ))}
              </div>

              <section className="about-team-contact mt-6 rounded-2xl border border-blue-200 bg-[#f5fbff] p-5 shadow-sm" aria-label="Team contact details">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Project contact</p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">Connect with the delivery team</h3>
                    <p className="mt-1 text-sm text-slate-600">Use email for project questions, or use SMS and phone for a quick response.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href={`mailto:${teamEmail}?subject=BDU%20Smart%20Store%20project%20enquiry`} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700">
                      <Mail className="h-4 w-4" /> Email
                    </a>
                    <a href={`tel:${teamPhone}`} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50">
                      <Phone className="h-4 w-4" /> Call
                    </a>
                    <a href={`sms:${teamPhone}?body=Hello%20BDU%20Smart%20Store%20team`} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50">
                      <MessageCircle className="h-4 w-4" /> SMS
                    </a>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 border-t border-blue-100 pt-4 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between">
                  <span><strong>Email:</strong> {teamEmail}</span>
                  <span><strong>Phone:</strong> 0960886793</span>
                  <button type="button" onClick={() => copyTeamContact(`${teamEmail} | 0960886793`, 'contact')} className="inline-flex items-center gap-1.5 font-bold text-blue-700 hover:text-blue-900">
                    <Copy className="h-3.5 w-3.5" /> {contactCopied === 'contact' ? 'Copied' : 'Copy contact'}
                  </button>
                </div>
                <form onSubmit={sendTeamMessage} className="mt-5 grid gap-3 border-t border-blue-100 pt-5" aria-label="Send a message to the delivery team">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input type="text" value={teamMessage.name} onChange={(event) => setTeamMessage((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" aria-label="Your name" required className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" />
                    <input type="email" value={teamMessage.email} onChange={(event) => setTeamMessage((current) => ({ ...current, email: event.target.value }))} placeholder="Your email" aria-label="Your email" required className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" />
                  </div>
                  <input type="text" value={teamMessage.subject} onChange={(event) => setTeamMessage((current) => ({ ...current, subject: event.target.value }))} placeholder="Subject" aria-label="Message subject" required className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" />
                  <textarea value={teamMessage.message} onChange={(event) => setTeamMessage((current) => ({ ...current, message: event.target.value }))} placeholder="Write your project message" aria-label="Project message" rows={3} required className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">Email delivery is handled by the server when SMTP is configured. SMS opens your device messaging app.</p>
                    <button type="submit" disabled={teamMessageSending} className="inline-flex items-center gap-2 rounded-lg bg-[#003366] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#064b88] disabled:cursor-wait disabled:opacity-60">
                      {teamMessageSending ? 'Delivering...' : 'Send tracked message'}
                    </button>
                  </div>
                  {teamMessageStatus.text && <p role="status" className={`rounded-lg px-3 py-2 text-xs font-semibold ${teamMessageStatus.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    {teamMessageStatus.text}{teamMessageStatus.reference && <span className="mt-1 block text-[10px]">Reference: {teamMessageStatus.reference}</span>}
                  </p>}
                </form>
              </section>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-[#d4af37]/40 bg-[#003366] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* About */}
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

            {/* Contact */}
            <div>
              <h4 className="text-white font-semibold mb-4">Contact Info</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-center gap-2">📍 Bahir Dar University, Bahir Dar, Ethiopia</li>
                <li className="flex items-center gap-2">📞 +251 58 320 9653</li>
                <li className="flex items-center gap-2">📧 it.support@bdu.edu.et</li>
              </ul>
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

export default AboutPage;
