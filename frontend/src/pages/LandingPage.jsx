import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Activity,
  BrainCircuit,
  Boxes,
  CheckCircle2,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SharedHeader from '../components/SharedHeader';
import NewsletterSignup from '../components/NewsletterSignup';
import { useDarkMode } from '../hooks/useDarkMode';
import api from '../services/api';
import campusImage1 from '../assets/image.png';
import campusImage2 from '../assets/image1.png';
import campusImage3 from '../assets/image2.png';
import campusImage4 from '../assets/image3.png';
import campusImage5 from '../assets/image4.png';
import campusImage6 from '../assets/image5.png';
import bduLogo from '../assets/logo.png';

const smartRoleViews = [
  {
    role: 'Requester',
    label: 'Smart request assistant',
    description: 'Guides every request with clear item selection, quantities, purpose, and approval progress.',
    signal: 'Request validation and status tracking',
    metric: 'LIVE',
    metricLabel: 'workflow state',
    icon: CheckCircle2,
    color: 'blue',
  },
  {
    role: 'Storekeeper',
    label: 'Inventory intelligence',
    description: 'Surfaces low-stock items, prioritizes ready issues, and keeps every stock movement traceable.',
    signal: 'Availability and reorder checks',
    metric: 'LIVE',
    metricLabel: 'stock controls',
    icon: Boxes,
    color: 'emerald',
  },
  {
    role: 'Administrator',
    label: 'Decision command center',
    description: 'Turns approvals, assignments, audits, and reports into one reliable operational view.',
    signal: 'Approvals, assignments, reports, and audit history',
    metric: 'RBAC',
    metricLabel: 'role controls',
    icon: BrainCircuit,
    color: 'amber',
  },
];

const socialLinks = [
  { href: 'https://www.facebook.com/bduethiopia', label: 'Facebook', symbol: 'f' },
  { href: 'https://www.twitter.com/bdueduet', label: 'X', symbol: 'X' },
  { href: 'https://www.instagram.com/bduethiopia/', label: 'Instagram', symbol: '◎' },
  { href: 'https://et.linkedin.com/school/bduethiopia/', label: 'LinkedIn', symbol: 'in' },
  { href: 'https://www.youtube.com/', label: 'YouTube', symbol: '▶' },
];

const smartHighlights = [
  { title: 'Approval speed', value: '2.3x', detail: 'Faster review cycles across departments', accent: 'bg-blue-100 text-blue-700' },
  { title: 'Request visibility', value: '100%', detail: 'Every move remains traceable', accent: 'bg-emerald-100 text-emerald-700' },
  { title: 'Operational clarity', value: '24/7', detail: 'Real-time dashboards and alerts', accent: 'bg-amber-100 text-amber-700' },
];

const quickActions = [
  {
    id: 'request',
    label: 'Create request',
    summary: 'Start a material request with clear purpose, cost center, and delivery data.',
    badge: 'Requester workflow',
  },
  {
    id: 'review',
    label: 'Review approval',
    summary: 'Head-level actions remain visible, controlled, and fully auditable.',
    badge: 'Approval flow',
  },
  {
    id: 'inventory',
    label: 'Track stock',
    summary: 'Live visibility into availability, low stock, and required restocking.',
    badge: 'Inventory health',
  },
];

const faqItems = [
  {
    question: 'How does the request process stay transparent?',
    answer: 'Each request moves through a clear approval chain with status updates, validation, and audit records so every decision is visible and accountable.',
  },
  {
    question: 'Can different roles work in the same workflow?',
    answer: 'Yes. Requesters, heads, storekeepers, property administrators, clerks, and admins each see a role-specific view while sharing the same secure workflow.',
  },
  {
    question: 'Does the dashboard support live operational updates?',
    answer: 'The interface continuously reflects workflow activity and stores key metrics in a central view so campus teams can respond quickly and with confidence.',
  },
];

export const LandingPage = () => {
  const { darkMode } = useDarkMode();
  const [systemStatus, setSystemStatus] = useState('checking');
  const [activeQuickAction, setActiveQuickAction] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  const campusSlides = [
    {
      title: 'Bahir Dar University Main Gate',
      image: campusImage1,
      headline: 'Connected campus access.',
      description: 'Keep every store request moving clearly from the first submission to the final issue.',
      operations: 'LIVE',
      growth: 'Workflow connected',
      feature: 'Request tracking',
    },
    {
      title: 'Bahir Dar Institute of Technology',
      image: campusImage2,
      headline: 'Better systems for every department.',
      description: 'Coordinate materials, approvals, and accountability in one bright, focused workspace.',
      operations: 'LIVE',
      growth: 'Approval flow connected',
      feature: 'Approval workflows',
    },
    {
      title: 'Bahir Dar University Academic Complex',
      image: campusImage3,
      headline: 'Clarity across campus operations.',
      description: 'Give teams the live information they need to make faster and more confident decisions.',
      operations: 'LIVE',
      growth: 'Dashboard data connected',
      feature: 'Live dashboards',
    },
    {
      title: 'Blue Nile Campus Landscape',
      image: campusImage4,
      headline: 'Resources that keep learning moving.',
      description: 'Track materials transparently so the right resources reach the right people on time.',
      operations: 'LIVE',
      growth: 'Inventory flow connected',
      feature: 'Inventory intelligence',
    },
    {
      title: 'BDU Sports and Recreation Grounds',
      image: campusImage5,
      headline: 'One rhythm for every request.',
      description: 'Replace scattered updates with a simple workflow built for repeated daily action.',
      operations: 'LIVE',
      growth: 'Issue flow connected',
      feature: 'Faster fulfillment',
    },
    {
      title: 'Bahir Dar University Campus View',
      image: campusImage6,
      headline: 'A stronger view of what comes next.',
      description: 'Use reliable records and reporting to plan the next stage of campus service.',
      operations: 'LIVE',
      growth: 'Reporting flow connected',
      feature: 'Reports and audit trails',
    },
  ];

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [activeRoleView, setActiveRoleView] = useState(0);

  const valuePillars = [
    {
      title: 'Request lifecycle clarity',
      text: 'From first request to issue release, every action stays visible to the right decision-maker.',
      icon: '🔄',
    },
    {
      title: 'Inventory confidence',
      text: 'Track stock in real time and avoid shortages, delays, and duplicate ordering mistakes.',
      icon: '📦',
    },
    {
      title: 'Approval accountability',
      text: 'Heads and administrators can review decisions with clear records and audit-ready traceability.',
      icon: '✅',
    },
    {
      title: 'Operational visibility',
      text: 'Leadership gets practical dashboards and reporting that supports better daily planning.',
      icon: '📊',
    },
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

  useEffect(() => {
    if (isPaused) return undefined;

    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % campusSlides.length);
    }, 4200);

    return () => clearInterval(timer);
  }, [campusSlides.length, isPaused]);

  const goToSlide = (slideIndex) => {
    setActiveSlide((slideIndex + campusSlides.length) % campusSlides.length);
  };

  const activeRole = smartRoleViews[activeRoleView];
  const ActiveRoleIcon = activeRole.icon;
  const activeQuick = quickActions[activeQuickAction];

  return (
    <div className={`public-page min-h-screen ${darkMode ? 'bg-[#07111f] text-white' : 'bg-white text-slate-900'}`}>
      <SharedHeader />

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden bg-[#062b58] py-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(90,174,232,0.34),_transparent_38%)]" />

        <div className="relative w-full">
          <div
            className="relative h-[560px] overflow-hidden md:h-[640px] lg:h-[720px]"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') goToSlide(activeSlide - 1);
              if (event.key === 'ArrowRight') goToSlide(activeSlide + 1);
              if (event.key === ' ') setIsPaused((previous) => !previous);
            }}
            tabIndex={0}
            aria-label="Interactive campus showcase"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={campusSlides[activeSlide].title}
                src={campusSlides[activeSlide].image}
                alt={campusSlides[activeSlide].title}
                initial={{ opacity: 0.9, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1.02 }}
                exit={{ opacity: 0.9, scale: 1.04 }}
                transition={{ duration: 1.5, ease: 'easeInOut' }}
                className="campus-image h-full w-full object-cover"
              />
            </AnimatePresence>

            <div className="absolute inset-0 bg-gradient-to-r from-[#062b58]/48 via-[#062b58]/12 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#062b58]/52 via-[#062b58]/5 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 z-10">
              <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-10 md:pb-14">
                <div className="max-w-3xl">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide}
                      initial={{ opacity: 0, x: activeSlide % 2 === 0 ? -36 : 36, y: 18 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      exit={{ opacity: 0, x: activeSlide % 2 === 0 ? 24 : -24, y: -8 }}
                      transition={{ duration: 0.75, ease: 'easeOut' }}
                      className="space-y-5"
                    >
                    <motion.div
                      initial={{ opacity: 0, x: -26, y: 14 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 1.0, ease: 'easeOut' }}
                      className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/12 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-sm"
                    >
                      <Sparkles size={12} />
                      {campusSlides[activeSlide].title}
                    </motion.div>

                    <motion.h1
                      initial={{ opacity: 0, x: -32, y: 24 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 1.15, delay: 0.1, ease: 'easeOut' }}
                      className="text-4xl font-black leading-[0.94] text-white md:text-5xl lg:text-7xl"
                    >
                      Smarter university
                      <br />
                      operations.
                      <span className="block text-[#f0d778]">{campusSlides[activeSlide].headline}</span>
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0, x: -24, y: 18 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 1.1, delay: 0.2, ease: 'easeOut' }}
                      className="max-w-xl text-base font-medium leading-7 text-blue-50/95 md:text-lg md:leading-8"
                    >
                      {campusSlides[activeSlide].description}
                    </motion.p>

                    <div className="flex flex-wrap gap-4 pt-2">
                      <Link to="/login" className="inline-flex items-center gap-2 rounded-lg bg-[#d4af37] px-7 py-3.5 text-base font-bold text-[#003366] transition hover:bg-[#f0d778]">
                        Get Started <ArrowRight size={18} />
                      </Link>
                      <Link to="/features" className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-7 py-3.5 text-base font-bold text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-white/20">
                        Explore Features
                      </Link>
                    </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="absolute right-4 top-24 z-10 hidden md:block">
              <motion.div
                key={activeSlide}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-white/35 bg-white/12 p-4 text-white backdrop-blur-md"
              >
                <div className="text-[10px] uppercase tracking-[0.2em] text-blue-100/80">System status</div>
                <div className="mt-2 text-3xl font-bold text-[#8dccf2]">{campusSlides[activeSlide].operations}</div>
                <div className={`text-xs font-semibold ${systemStatus === 'connected' ? 'text-emerald-700' : systemStatus === 'degraded' ? 'text-amber-700' : 'text-red-600'}`}>
                  {systemStatus === 'checking' ? 'Checking API...' : systemStatus === 'connected' ? campusSlides[activeSlide].growth : systemStatus === 'degraded' ? 'Database degraded' : 'API unavailable'}
                </div>
              </motion.div>
            </div>

            <div className="absolute inset-x-4 bottom-6 z-10 flex items-end justify-between md:inset-x-8 md:bottom-8">
              <div className="flex items-center gap-2" role="tablist" aria-label="Campus image slides">
                {campusSlides.map((slide, index) => (
                  <button
                    key={slide.title}
                    type="button"
                    aria-label={`Go to slide ${index + 1}`}
                    onClick={() => goToSlide(index)}
                    role="tab"
                    aria-selected={index === activeSlide}
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      index === activeSlide ? 'w-12 bg-blue-300 shadow-none' : 'w-2.5 bg-white/70 hover:bg-white'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide - 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/80 text-[#073b61] backdrop-blur transition hover:bg-white"
                  aria-label="Previous campus image"
                >
                  <ArrowLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaused((previous) => !previous)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/80 text-[#073b61] backdrop-blur transition hover:bg-white"
                  aria-label={isPaused ? 'Play campus slideshow' : 'Pause campus slideshow'}
                >
                  {isPaused ? <Play size={16} /> : <Pause size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide + 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/80 text-[#073b61] backdrop-blur transition hover:bg-white"
                  aria-label="Next campus image"
                >
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 h-1 bg-white/35" style={{ width: `${((activeSlide + 1) / campusSlides.length) * 100}%` }} />
          </div>
        </div>
      </section>

      <a
        href="#overview"
        className="group flex items-center justify-center gap-2 bg-white py-4 text-xs font-bold uppercase tracking-[0.2em] text-[#003366] transition hover:bg-[#eef5ff]"
      >
        Explore the system
        <ArrowDown size={15} className="transition-transform group-hover:translate-y-1" />
      </a>

      <section id="overview" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 28, x: 0 }}
            whileInView={{ opacity: 1, y: 0, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="text-center max-w-4xl mx-auto mb-12"
          >
            <p className="text-[#0b4f8a] font-semibold uppercase tracking-[0.2em] text-xs mb-3">Bahir Dar University Excellence</p>
            <h2 className="text-4xl font-bold text-slate-900 md:text-5xl">A modern university system for smarter campus operations</h2>
            <p className="mt-5 text-lg text-slate-600 leading-8">
              Built for the realities of day-to-day university life: responsive approvals, better material planning, cleaner records, and more confident decisions across every department.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {valuePillars.map((pillar, index) => (
              <motion.div
                key={pillar.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: index * 0.08, ease: 'easeOut' }}
                whileHover={{ y: -8 }}
                className="landing-value-pillar rounded-[24px] border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-6"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl">
                  {pillar.icon}
                </div>
                <h3 className="mb-2 text-xl font-bold text-slate-900">{pillar.title}</h3>
                <p className="text-sm leading-7 text-slate-600">{pillar.text}</p>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14">
            {[
              {
                title: 'Academic Infrastructure',
                desc: 'A connected university system that supports teaching, planning, resource coordination, and campus reporting.',
                image: campusImage2,
              },
              {
                title: 'Campus Service Management',
                desc: 'From store requests to material issuance, every campus transaction is tracked transparently and efficiently.',
                image: campusImage3,
              },
              {
                title: 'Operational Excellence',
                desc: 'Faster processing, reduced delays, and stronger accountability across Bahir Dar University departments.',
                image: campusImage5,
              }
            ].map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, x: index % 2 === 0 ? -26 : 26, y: 22 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7, delay: index * 0.1, ease: 'easeOut' }}
                whileHover={{ y: -8, scale: 1.01 }}
                className="group overflow-hidden rounded-[28px] border border-slate-200 bg-slate-50"
              >
                <div className="overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="campus-card-image h-72 w-full object-cover transition duration-700 group-hover:scale-110"
                  />
                </div>
                <div className="p-6">
                  <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 mb-3">
                    <TrendingUp size={14} />
                    Campus Performance
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3">{item.title}</h3>
                  <p className="text-slate-600 leading-7">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-16">
            <div className="mb-8 text-center">
              <p className="text-blue-600 font-semibold uppercase tracking-[0.18em] text-xs mb-2">Campus Gallery</p>
              <h3 className="text-3xl font-bold text-slate-900">BDU in motion</h3>
            </div>

            <div className="side-scroll-gallery flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">
              {campusSlides.map((slide, index) => (
                <motion.button
                  key={slide.title}
                  type="button"
                  onClick={() => goToSlide(index)}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20, y: 18 }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: index * 0.08, ease: 'easeOut' }}
                  className={`group min-w-[290px] snap-start overflow-hidden rounded-[26px] border bg-slate-50 text-left transition md:min-w-[380px] ${
                    activeSlide === index ? 'border-[#d4af37]' : 'border-slate-200'
                  }`}
                >
                  <div className="overflow-hidden">
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="campus-card-image h-64 w-full object-cover transition duration-700 group-hover:scale-110 md:h-72"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-semibold text-slate-800">{slide.title}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#b9d8ee] bg-[#f5faff] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]">
            <motion.div
              initial={{ opacity: 0, x: -28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            >
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Intelligence built in</p>
              <h2 className="max-w-xl text-4xl font-black tracking-tight text-slate-900 md:text-5xl">
                Smart workspaces for every campus role.
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
                The system adapts its guidance, alerts, and next actions to the person using it, so every team sees less noise and more useful decisions.
              </p>

              <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Smart role views">
                {smartRoleViews.map((view, index) => (
                  <button
                    key={view.role}
                    type="button"
                    role="tab"
                    aria-selected={activeRoleView === index}
                    onClick={() => setActiveRoleView(index)}
                    className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                      activeRoleView === index
                        ? 'border-[#003366] bg-[#003366] text-white'
                        : 'border-[#b9d8ee] bg-white text-slate-600 hover:border-[#5aaee8] hover:text-[#003366]'
                    }`}
                  >
                    {view.role}
                  </button>
                ))}
              </div>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeRole.role}
                initial={{ opacity: 0, x: 28, y: 12 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={{ opacity: 0, x: -18, y: -8 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="rounded-[28px] border border-[#b9d8ee] bg-white p-6 md:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e1f1fb] text-[#003366]">
                      <ActiveRoleIcon size={28} />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0b4f8a]">Smart mode active</p>
                      <h3 className="mt-1 text-2xl font-black text-slate-900">{activeRole.label}</h3>
                    </div>
                  </div>
                  <Activity className="text-[#d4af37]" aria-hidden="true" />
                </div>

                <p className="mt-6 max-w-xl text-base leading-7 text-slate-600">{activeRole.description}</p>

                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  <div className="landing-signal-card rounded-2xl bg-[#eef5ff] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0b4f8a]">Live signal</p>
                    <p className="mt-2 font-bold text-[#003366]">{activeRole.signal}</p>
                  </div>
                  <div className="landing-metric-card rounded-2xl bg-[#fffaf0] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8a6b00]">Smart metric</p>
                    <p className="mt-1 text-3xl font-black text-[#6f5600]">{activeRole.metric}</p>
                    <p className="text-xs font-medium text-slate-600">{activeRole.metricLabel}</p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-slate-600">
                  <CheckCircle2 size={17} className="text-[#0b4f8a]" />
                  Next best action is always visible
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Powerful Tools Section */}
      <section id="features" className="bg-[#f5faff] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Powerful Tools for Every Role</h2>
            <p className="text-slate-600">Role-based access. Smarter workflows. Better results.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            {[
              { icon: '📦', title: 'Storekeeper', desc: 'Manage stock, fulfill requests and issue materials efficiently.' },
              { icon: '📋', title: 'Clerk', desc: 'Record transactions, generate documents, and maintain accurate records.' },
              { icon: '👤', title: 'Head', desc: 'Review and approve requests with complete visibility and control.' },
              { icon: '🔐', title: 'Property Admin', desc: 'Authorize requests and assign storekeepers securely.' },
              { icon: '⚙️', title: 'Admin', desc: 'Manage users, roles, permissions, and system settings.' }
            ].map((role, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: idx % 2 === 0 ? -28 : 28, y: 20 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: 'easeOut' }}
                whileHover={{ y: -6 }}
                className="rounded-lg border border-[#b9d8ee] bg-white p-4 text-center transition hover:border-[#5aaee8]"
              >
                <div className="text-4xl mb-3">{role.icon}</div>
                <h3 className="text-slate-900 font-semibold mb-2">{role.title}</h3>
                <p className="text-slate-600 text-sm">{role.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { number: '5+', label: 'User Roles' },
              { number: '10K+', label: 'Transactions' },
              { number: '99%', label: 'Accuracy' },
              { number: '24/7', label: 'Support' }
            ].map((stat, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.08, ease: 'easeOut' }}
                className="rounded-lg border border-[#b9d8ee] bg-white p-6 text-center"
              >
                <p className="text-3xl font-bold text-[#0b4f8a]">{stat.number}</p>
                <p className="text-slate-600 mt-2">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b4f8a]">Live smart operations</p>
            <h2 className="text-4xl font-bold text-slate-900 md:text-5xl">A smarter command center for daily campus work</h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-[30px] border border-[#dfeaf7] bg-gradient-to-br from-[#f8fbff] via-white to-[#eef7ff] p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0b4f8a]">Operational snapshot</p>
                  <h3 className="mt-2 text-3xl font-black text-slate-900">BDU service flow</h3>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  System live
                </span>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {smartHighlights.map((item) => (
                  <div key={item.title} className={`rounded-2xl border border-slate-200 p-4 ${item.accent}`}>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em]">{item.title}</p>
                    <div className="mt-4 text-3xl font-black">{item.value}</div>
                    <p className="mt-2 text-xs leading-5 opacity-80">{item.detail}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 rounded-[24px] border border-[#dfeaf7] bg-slate-900 p-5 text-white shadow-xl shadow-slate-200/50">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">Quick actions</p>
                    <h4 className="mt-2 text-xl font-bold">Choose a workflow</h4>
                  </div>
                  <div className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-200">
                    {activeQuick.badge}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {quickActions.map((action, index) => (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => setActiveQuickAction(index)}
                      className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                        activeQuickAction === index
                          ? 'border-[#d4af37] bg-[#fff4c6] text-[#564400]'
                          : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/30 hover:bg-white/10'
                      }`}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm leading-7 text-slate-200">{activeQuick.summary}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {faqItems.map((item, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={item.question} className="overflow-hidden rounded-[22px] border border-[#e2ebf5] bg-white shadow-sm shadow-slate-100">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-sm font-bold text-slate-800">{item.question}</span>
                      <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition ${isOpen ? 'border-[#0b4f8a] bg-[#0b4f8a] text-white' : 'border-slate-200 text-slate-500'}`}>
                        <ArrowDown size={14} className={isOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-4">
                        <p className="text-sm leading-7 text-slate-600">{item.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-slate-900 mb-3">How It Works - Step by Step</h2>
            <p className="text-slate-600 text-lg">One request. Multiple steps. Complete control.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-5">
            {[
              { step: '01', title: 'Create Request', desc: 'Users create material requests by selecting items, quantity, and purpose. Requests are submitted for review.', color: 'bg-blue-100 text-blue-700', icon: '📝', badge: 'bg-blue-600' },
              { step: '02', title: 'Review & Approval', desc: 'The head reviews the request details and either approves or rejects it.', color: 'bg-[#e1f1fb] text-[#0b4f8a]', icon: '👤', badge: 'bg-[#5aaee8]' },
              { step: '03', title: 'Authorization', desc: 'Property administrator checks availability and authorizes the request.', color: 'bg-amber-100 text-amber-700', icon: '🛡️', badge: 'bg-amber-500' },
              { step: '04', title: 'Store Operations', desc: 'Storekeeper picks items and updates inventory based on approved requests.', color: 'bg-violet-100 text-violet-700', icon: '📦', badge: 'bg-violet-500' },
              { step: '05', title: 'Record & Update', desc: 'Clerk logs transactions, updates stock levels, and stores references.', color: 'bg-cyan-100 text-cyan-700', icon: '📊', badge: 'bg-cyan-500' },
              { step: '06', title: 'Reports & Monitoring', desc: 'The system generates reports and tracks data for better decisions.', color: 'bg-pink-100 text-pink-700', icon: '📈', badge: 'bg-pink-500' }
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -24 : 24, y: 24 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.65, delay: index * 0.07, ease: 'easeOut' }}
                whileHover={{ y: -6 }}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#b9d8ee]"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-full ${item.color} flex items-center justify-center text-xl`}>{item.icon}</div>
                  <span className="text-xs font-bold text-slate-500">0{index + 1}</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
                <div className="mt-4 flex justify-center">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.badge}`}></span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why BDU Smart Store */}
      <section id="about" className={`${darkMode ? 'bg-[#0d1f35]' : 'bg-[#f5faff]'} py-20 transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-slate-900 text-center mb-16">Why BDU Smart Store?</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {[
              { icon: '🔒', title: 'Secure & Reliable', desc: 'Role-based access and data security' },
              { icon: '⚡', title: 'Real-time Tracking', desc: 'Live updates on stock and requests' },
              { icon: '📊', title: 'Reports & Analytics', desc: 'Powerful insights and reporting' },
              { icon: '🎯', title: 'Easy to Use', desc: 'Simple interface for all user roles' },
              { icon: '📝', title: 'Audit & Transparency', desc: 'Track every action with full logs' }
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.08, ease: 'easeOut' }}
                className="text-center"
              >
                <div className="text-5xl mb-4">{feature.icon}</div>
                <h3 className="text-slate-900 font-semibold mb-2">{feature.title}</h3>
                <p className="text-slate-600 text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#eaf5ee] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[28px] border border-[#b9d8ee] bg-white p-6 md:p-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Ready for real-world impact</p>
                <h3 className="text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
                  Upgrade your campus store operations with a modern, accountable workflow.
                </h3>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/contact" className="inline-flex items-center justify-center rounded-full bg-[#003366] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#00264d] shadow-lg shadow-[#003366]/15">
                  Talk to the team
                </Link>
                <Link to="/login" className="inline-flex items-center justify-center rounded-full border border-[#d4af37]/60 bg-[#fffaf0] px-6 py-3 text-sm font-semibold text-[#003366] transition hover:border-[#d4af37] hover:bg-[#f8f1d8]">
                  Open workspace
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-[#d4af37]/40 bg-[#003366] py-12 text-white">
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
              <p className="text-gray-300 text-sm">Empowering university store operations through smart technology.</p>
              <div className="mt-5 flex items-center gap-3">
                {socialLinks.map(({ href, label, symbol }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    title={label}
                    className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/60 bg-[#003366] text-[#f8f1d8] shadow-sm shadow-[#003366]/20 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#003366] hover:bg-[#00264d] hover:text-white hover:shadow-md"
                  >
                    <span className="text-base font-black tracking-tight transition-transform duration-200 group-hover:scale-110">{symbol}</span>
                    <span className="sr-only">{label}</span>
                  </a>
                ))}
              </div>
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
                <li><Link to="/login" className="inline-flex items-center gap-1 text-gray-300 hover:text-[#d4af37]">Storekeeper <ArrowUpRight size={12} /></Link></li>
                <li><Link to="/login" className="inline-flex items-center gap-1 text-gray-300 hover:text-[#d4af37]">Clerk <ArrowUpRight size={12} /></Link></li>
                <li><Link to="/login" className="inline-flex items-center gap-1 text-gray-300 hover:text-[#d4af37]">Property Administrator <ArrowUpRight size={12} /></Link></li>
                <li><Link to="/login" className="inline-flex items-center gap-1 text-gray-300 hover:text-[#d4af37]">Admin <ArrowUpRight size={12} /></Link></li>
              </ul>
            </div>

            {/* Contact & Newsletter */}
            <div>
              <h4 className="text-white font-semibold mb-4">Contact Info</h4>
              <ul className="space-y-2 text-sm mb-6">
                <li className="text-gray-300">📍 Bahir Dar University, Bahir Dar, Ethiopia</li>
                <li className="text-gray-300">📞 +251 58 320 9653</li>
                <li className="text-gray-300">📧 it.support@bdu.edu.et</li>
              </ul>
              <NewsletterSignup />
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

export default LandingPage;
