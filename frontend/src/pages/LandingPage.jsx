import { useEffect, useRef, useState } from 'react';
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
  ClipboardList,
  Clock3,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
  UsersRound,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SharedHeader from '../components/SharedHeader';
import AnimatedCounter from '../components/AnimatedCounter';
import NewsletterSignup from '../components/NewsletterSignup';
import { useDarkMode } from '../hooks/useDarkMode';
import { useLanguage } from '../hooks/useLanguage';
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
    role: 'Clerk',
    label: 'Request verification desk',
    description: 'Verifies incoming requests, records store transactions, and keeps supporting documents accurate.',
    signal: 'Request checks and transaction records',
    metric: 'LIVE',
    metricLabel: 'verified records',
    icon: ClipboardList,
    color: 'blue',
  },
  {
    role: 'Head (Approver)',
    label: 'Department approval view',
    description: 'Reviews department requests, records approval decisions, and follows each request through the workflow.',
    signal: 'Department review and decisions',
    metric: 'LIVE',
    metricLabel: 'approval queue',
    icon: CheckCircle2,
    color: 'emerald',
  },
  {
    role: 'Property Administrator',
    label: 'Authorization command center',
    description: 'Authorizes approved requests and assigns fulfillment responsibilities across store operations.',
    signal: 'Authorization and fulfillment assignment',
    metric: 'RBAC',
    metricLabel: 'controlled actions',
    icon: BrainCircuit,
    color: 'amber',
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
    role: 'System Administrator',
    label: 'Decision command center',
    description: 'Manages user access, roles, permissions, and system settings with audit visibility.',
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
  { title: 'Approval speed', value: 2.3, decimals: 1, suffix: 'x', detail: 'Faster review cycles across departments', accent: 'bg-blue-100 text-blue-700' },
  { title: 'Request visibility', value: 100, suffix: '%', detail: 'Every move remains traceable', accent: 'bg-emerald-100 text-emerald-700' },
  { title: 'Operational clarity', value: 24, suffix: '/7', detail: 'Real-time dashboards and alerts', accent: 'bg-amber-100 text-amber-700' },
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

const publicStatDefinitions = [
  { key: 'activeUsers', label: 'Active users', icon: UsersRound },
  { key: 'requests', label: 'Requests', icon: ClipboardList },
  { key: 'catalogItems', label: 'Catalog items', icon: Boxes },
  { key: 'transactions', label: 'Transactions', icon: Activity },
];

const workflowSteps = [
  {
    step: '01',
    title: 'Create Request',
    role: 'Requester',
    desc: 'Requester selects items, enters quantities and purpose, then submits a material request.',
    systemControl: 'Request ID, validation, and status history are recorded.',
    icon: '📝',
    color: 'bg-blue-100 text-blue-700',
    badge: 'bg-blue-600',
  },
  {
    step: '02',
    title: 'Review & Approval',
    role: 'Department Head',
    desc: 'The head reviews the request details and either approves or rejects it.',
    systemControl: 'Department scope and valid status transitions are enforced by the server.',
    icon: '👤',
    color: 'bg-[#e1f1fb] text-[#0b4f8a]',
    badge: 'bg-[#5aaee8]',
  },
  {
    step: '03',
    title: 'Authorization',
    role: 'Property Administrator',
    desc: 'Property administrator checks availability and authorizes the request.',
    systemControl: 'Only approved requests can enter authorization and assignment.',
    icon: '🛡️',
    color: 'bg-amber-100 text-amber-700',
    badge: 'bg-amber-500',
  },
  {
    step: '04',
    title: 'Clerk Verification',
    role: 'Clerk',
    desc: 'Clerk verifies the authorized request before it enters Storekeeper operations.',
    systemControl: 'Only verified requests with a Storekeeper assignment can move to issue.',
    icon: '📋',
    color: 'bg-teal-100 text-teal-700',
    badge: 'bg-teal-500',
  },
  {
    step: '05',
    title: 'Store Operations',
    role: 'Storekeeper',
    desc: 'Storekeeper selects the real stock or asset, verifies quantity and condition, and issues it.',
    systemControl: 'Stock or asset availability is checked before completion is committed.',
    icon: '📦',
    color: 'bg-violet-100 text-violet-700',
    badge: 'bg-violet-500',
  },
  {
    step: '06',
    title: 'Receipt & Monitoring',
    role: 'Requester + System',
    desc: 'Requester confirms receipt while the system keeps reports, alerts, and workflow status up to date.',
    systemControl: 'Receipt details are audited, and reports and alerts reflect recorded activity.',
    icon: '📈',
    color: 'bg-pink-100 text-pink-700',
    badge: 'bg-pink-500',
  },
];

const AnimatedDatabaseStat = ({ value, label, icon: Icon }) => {
  const ref = useRef(null);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6 }}
      className="text-center"
    >
      <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#29b6f6] text-white shadow-sm">
        <Icon size={42} strokeWidth={2} aria-hidden="true" />
      </div>
      <AnimatedCounter value={value} className="mt-6 text-4xl font-extrabold tabular-nums text-black sm:text-5xl" />
      <p className="mt-2 text-xl font-normal text-slate-800 sm:text-2xl">{label}</p>
    </motion.div>
  );
};

export const LandingPage = () => {
  const { darkMode } = useDarkMode();
  const { language } = useLanguage();
  const [systemStatus, setSystemStatus] = useState('checking');
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [publicStats, setPublicStats] = useState(null);
  const [publicStatsError, setPublicStatsError] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState(0);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState(null);
  const [isGalleryZoomed, setIsGalleryZoomed] = useState(false);
  const galleryDialogRef = useRef(null);
  const galleryTriggerRef = useRef(null);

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
    let active = true;
    const loadPublicStats = () => {
      api.get('/public/stats')
        .then((response) => {
          const stats = response.data?.data;
          const valid = stats && publicStatDefinitions.every(({ key }) => Number.isSafeInteger(stats[key]) && stats[key] >= 0);
          if (!valid) throw new Error('The public statistics response is invalid.');
          if (active) {
            setPublicStats(stats);
            setPublicStatsError(false);
          }
        })
        .catch(() => {
          if (active) setPublicStatsError(true);
        });
    };

    loadPublicStats();
    const timer = window.setInterval(loadPublicStats, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isPaused || selectedGalleryIndex !== null) return undefined;

    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % campusSlides.length);
    }, 4200);

    return () => clearInterval(timer);
  }, [campusSlides.length, isPaused, selectedGalleryIndex]);

  const goToSlide = (slideIndex) => {
    setActiveSlide((slideIndex + campusSlides.length) % campusSlides.length);
  };

  const openGalleryImage = (imageIndex) => {
    if (selectedGalleryIndex === null) galleryTriggerRef.current = document.activeElement;
    const nextIndex = (imageIndex + campusSlides.length) % campusSlides.length;
    setActiveSlide(nextIndex);
    setSelectedGalleryIndex(nextIndex);
    setIsGalleryZoomed(false);
  };

  useEffect(() => {
    if (selectedGalleryIndex === null) {
      galleryTriggerRef.current?.focus?.({ preventScroll: true });
      galleryTriggerRef.current = null;
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    galleryDialogRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedGalleryIndex(null);
        setIsGalleryZoomed(false);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const step = event.key === 'ArrowLeft' ? -1 : 1;
        const nextIndex = (selectedGalleryIndex + step + campusSlides.length) % campusSlides.length;
        setSelectedGalleryIndex(nextIndex);
        setActiveSlide(nextIndex);
        setIsGalleryZoomed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [campusSlides.length, selectedGalleryIndex]);

  const activeRole = smartRoleViews[activeRoleView];
  const ActiveRoleIcon = activeRole.icon;
  const activeQuick = quickActions[activeQuickAction];
  const statusPresentation = {
    checking: {
      label: 'Checking',
      detail: 'Checking API...',
      indicator: 'bg-sky-300',
      badge: 'border-sky-200/30 bg-sky-300/15 text-sky-100',
    },
    connected: {
      label: 'Live',
      detail: campusSlides[activeSlide].growth,
      indicator: 'bg-emerald-300',
      badge: 'border-emerald-200/30 bg-emerald-300/15 text-emerald-100',
      detailColor: 'text-emerald-300',
    },
    degraded: {
      label: 'Degraded',
      detail: 'Database degraded',
      indicator: 'bg-amber-300',
      badge: 'border-amber-200/30 bg-amber-300/15 text-amber-100',
    },
    offline: {
      label: 'Offline',
      detail: 'API unavailable',
      indicator: 'bg-red-400',
      badge: 'border-red-300/50 bg-red-500/20 text-red-200',
      detailColor: 'text-red-300',
    },
  }[systemStatus];
  const clockLocale = language === 'am' ? 'am-ET' : 'en-ET';
  const formattedTime = new Intl.DateTimeFormat(clockLocale, {
    timeZone: 'Africa/Addis_Ababa',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(currentTime);
  const formattedDate = new Intl.DateTimeFormat(clockLocale, {
    timeZone: 'Africa/Addis_Ababa',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(currentTime);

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
            <button
              type="button"
              onClick={() => openGalleryImage(activeSlide)}
              aria-label="View full-size campus image"
              className="absolute inset-0 z-[1] cursor-zoom-in focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#d4af37]"
            />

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
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-[250px] rounded-2xl border border-white/40 bg-[#062b58]/90 p-4 text-white shadow-xl shadow-[#001a35]/30 backdrop-blur-xl"
                aria-label="System status and Bahir Dar local time"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity size={15} className="text-blue-200" aria-hidden="true" />
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-100">System status</span>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-black uppercase tracking-wide ${statusPresentation.badge}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${statusPresentation.indicator} ${systemStatus === 'connected' ? 'animate-pulse' : ''}`} />
                    {statusPresentation.label}
                  </span>
                </div>
                <p className={`mt-2 text-xs font-semibold leading-5 ${statusPresentation.detailColor || 'text-white/90'}`}>{statusPresentation.detail}</p>
                <div className="my-3 border-t border-white/20" />
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-100">
                  <Clock3 size={13} aria-hidden="true" />
                  <span>Bahir Dar · EAT</span>
                </div>
                <time dateTime={currentTime.toISOString()} className="mt-1 block text-3xl font-black leading-tight tabular-nums tracking-wide text-white">
                  {formattedTime}
                </time>
                <p className="mt-1 text-[11px] font-medium text-blue-100/85">{formattedDate} · UTC+3</p>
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
                  onClick={() => openGalleryImage(activeSlide)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/80 text-[#073b61] backdrop-blur transition hover:bg-white"
                  aria-label="View full-size campus image"
                >
                  <ZoomIn size={17} />
                </button>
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
                imageIndex: 1,
              },
              {
                title: 'Campus Service Management',
                desc: 'From store requests to material issuance, every campus transaction is tracked transparently and efficiently.',
                image: campusImage3,
                imageIndex: 2,
              },
              {
                title: 'Operational Excellence',
                desc: 'Faster processing, reduced delays, and stronger accountability across Bahir Dar University departments.',
                image: campusImage5,
                imageIndex: 4,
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
                  <button
                    type="button"
                    onClick={() => openGalleryImage(item.imageIndex)}
                    aria-label={`View image ${item.imageIndex + 1}`}
                    className="block w-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-[#d4af37]"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="campus-card-image h-72 w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                  </button>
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
                  onClick={() => openGalleryImage(index)}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20, y: 18 }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: index * 0.08, ease: 'easeOut' }}
                  className={`group min-w-[290px] snap-start overflow-hidden rounded-[26px] border bg-slate-50 text-left transition md:min-w-[380px] ${
                    activeSlide === index ? 'border-[#d4af37]' : 'border-slate-200'
                  }`}
                  aria-label={`View image ${index + 1}: ${slide.title}`}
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

          <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: '📝', title: 'Requester', desc: 'Create material requests and track progress through each approval step.' },
              { icon: '📦', title: 'Storekeeper', desc: 'Manage stock, fulfill requests and issue materials efficiently.' },
              { icon: '📋', title: 'Clerk', desc: 'Record transactions, generate documents, and maintain accurate records.' },
              { icon: '👤', title: 'Head (Approver)', desc: 'Review and approve requests with complete visibility and control.' },
              { icon: '🔐', title: 'Property Administrator', desc: 'Authorize requests and assign storekeepers securely.' },
              { icon: '⚙️', title: 'System Administrator', desc: 'Manage users, roles, permissions, and system settings.' }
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

        </div>
      </section>

      <section aria-label="Live database statistics" className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-x-4 gap-y-14 lg:grid-cols-4 lg:gap-8">
            {publicStatDefinitions.map((stat) => (
              <AnimatedDatabaseStat
                key={stat.key}
                value={publicStats?.[stat.key] ?? null}
                label={stat.label}
                icon={stat.icon}
              />
            ))}
          </div>
          {publicStatsError && (
            <p role="alert" className="mt-8 text-center text-sm font-medium text-rose-700">
              Live database statistics are unavailable. Please refresh the page to try again.
            </p>
          )}
          {!publicStats && !publicStatsError && (
            <p role="status" className="mt-8 text-center text-sm font-medium text-slate-500">
              Loading live database statistics...
            </p>
          )}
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
                    <div className="mt-4 text-3xl font-black">
                      <AnimatedCounter value={item.value} suffix={item.suffix} decimals={item.decimals} />
                    </div>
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
      <section id="how" className={`${darkMode ? 'bg-[#07111f]' : 'bg-white'} py-20 transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f8a]">Interactive workflow</p>
            <h2 className={`text-4xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-slate-900'}`}>How It Works - Step by Step</h2>
            <p className={`text-lg ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>One request. Multiple steps. Complete control.</p>
            <p className={`mt-3 text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Choose a step to see who is responsible and how the system protects the workflow.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
            {workflowSteps.map((item, index) => (
              <motion.button
                key={item.step}
                type="button"
                aria-pressed={activeWorkflowStep === index}
                aria-controls="workflow-step-details"
                onClick={() => setActiveWorkflowStep(index)}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.65, delay: index * 0.07, ease: 'easeOut' }}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
                className={`group relative min-h-[245px] rounded-2xl border p-5 text-left shadow-sm transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5aaee8]/40 ${
                  activeWorkflowStep === index
                    ? darkMode
                      ? 'border-[#5aaee8] bg-[#0d1f35] shadow-lg shadow-black/20'
                      : 'border-[#5aaee8] bg-white shadow-lg shadow-blue-900/10'
                    : darkMode
                      ? 'border-slate-700 bg-[#0d1f35] hover:border-[#5aaee8]'
                      : 'border-slate-200 bg-white hover:border-[#b9d8ee] hover:shadow-md'
                }`}
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl shadow-sm ${item.color}`}>{item.icon}</div>
                  <span className={`text-xs font-extrabold tracking-widest ${activeWorkflowStep === index ? 'text-[#0b4f8a]' : darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{item.step}</span>
                </div>
                <h3 className={`mb-2 text-base font-extrabold leading-snug ${darkMode ? 'text-white' : 'text-slate-900'}`}>{item.title}</h3>
                <p className={`line-clamp-3 text-sm leading-6 ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>{item.desc}</p>
                <div className="mt-5 flex items-center justify-between gap-2">
                  <span className={`truncate text-[10px] font-bold uppercase tracking-wide ${darkMode ? 'text-[#8dccf2]' : 'text-[#0b4f8a]'}`}>{item.role}</span>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.badge} ${activeWorkflowStep === index ? 'ring-4 ring-[#5aaee8]/20' : ''}`} aria-hidden="true" />
                </div>
                {activeWorkflowStep === index && (
                  <span className="absolute inset-x-5 bottom-0 h-1 rounded-full bg-gradient-to-r from-[#0b4f8a] to-[#5aaee8]" aria-hidden="true" />
                )}
              </motion.button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={workflowSteps[activeWorkflowStep].step}
              id="workflow-step-details"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className={`mt-7 overflow-hidden rounded-3xl border ${
                darkMode ? 'border-[#416581] bg-[#0d1f35]' : 'border-[#d5e7f5] bg-gradient-to-br from-[#f5faff] via-white to-[#eef7ff]'
              }`}
            >
              <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
                <div>
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl ${workflowSteps[activeWorkflowStep].color}`}>
                      {workflowSteps[activeWorkflowStep].icon}
                    </span>
                    <span className={`text-xs font-extrabold uppercase tracking-[0.16em] ${darkMode ? 'text-[#8dccf2]' : 'text-[#0b4f8a]'}`}>
                      Step {workflowSteps[activeWorkflowStep].step} of {workflowSteps.length}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${darkMode ? 'bg-[#07111f] text-[#f0d778]' : 'bg-white text-[#6f5600] shadow-sm'}`}>
                      {workflowSteps[activeWorkflowStep].role}
                    </span>
                  </div>
                  <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>{workflowSteps[activeWorkflowStep].title}</h3>
                  <p className={`mt-3 max-w-3xl text-sm leading-7 ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>{workflowSteps[activeWorkflowStep].desc}</p>
                  <div className={`mt-4 rounded-2xl p-4 text-sm leading-6 ${darkMode ? 'bg-[#07111f] text-[#a7c9e3]' : 'bg-white/80 text-slate-600'}`}>
                    <span className={`font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>System control: </span>
                    {workflowSteps[activeWorkflowStep].systemControl}
                  </div>
                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700" role="progressbar" aria-label="Workflow progress" aria-valuemin={1} aria-valuemax={workflowSteps.length} aria-valuenow={activeWorkflowStep + 1}>
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#0b4f8a] to-[#5aaee8]"
                      animate={{ width: `${((activeWorkflowStep + 1) / workflowSteps.length) * 100}%` }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 md:justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveWorkflowStep((step) => Math.max(0, step - 1))}
                    disabled={activeWorkflowStep === 0}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-[#5aaee8] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200"
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Previous
                  </button>
                  {activeWorkflowStep < workflowSteps.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveWorkflowStep((step) => Math.min(workflowSteps.length - 1, step + 1))}
                      className="inline-flex items-center gap-2 rounded-full bg-[#003366] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0b4f8a]"
                    >
                      Next step <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  ) : (
                    <Link to="/how-it-works" className="inline-flex items-center gap-2 rounded-full bg-[#003366] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0b4f8a]">
                      Explore full workflow <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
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

      <AnimatePresence>
        {selectedGalleryIndex !== null && (
          <motion.div
            ref={galleryDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-image-title"
            aria-describedby="gallery-image-caption"
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedGalleryIndex(null);
                setIsGalleryZoomed(false);
              }
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#062b58]/75 p-2 backdrop-blur-md sm:p-5"
          >
            <div className={`flex max-h-[94dvh] w-full max-w-7xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${
              darkMode ? 'border-slate-700 bg-[#0d1f35]' : 'border-white bg-white'
            }`}>
              <div className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
                <div className="min-w-0">
                  <p className={`text-[10px] font-extrabold uppercase tracking-[0.18em] ${darkMode ? 'text-[#8dccf2]' : 'text-[#0b4f8a]'}`}>Campus Gallery</p>
                  <h2 id="gallery-image-title" className={`mt-1 truncate text-base font-black sm:text-lg ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    {campusSlides[selectedGalleryIndex].title}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span aria-live="polite" className={`rounded-full px-3 py-2 text-xs font-bold ${
                    darkMode ? 'bg-white/10 text-slate-200' : 'bg-[#f1f7fc] text-slate-600'
                  }`}>
                    {selectedGalleryIndex + 1} / {campusSlides.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsGalleryZoomed((zoomed) => !zoomed)}
                    aria-label={isGalleryZoomed ? 'Zoom out' : 'Zoom in'}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4af37] ${
                      darkMode ? 'border-white/15 bg-white/10 text-white hover:bg-white/20' : 'border-slate-200 bg-white text-[#003366] shadow-sm hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    {isGalleryZoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGalleryIndex(null);
                      setIsGalleryZoomed(false);
                    }}
                    aria-label="Close image viewer"
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4af37] ${
                      darkMode ? 'border-white/15 bg-white/10 text-white hover:bg-white/20' : 'border-slate-200 bg-white text-[#003366] shadow-sm hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
                    }`}
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>

              <div className={`relative mx-3 flex min-h-[220px] max-h-[62dvh] flex-1 items-center justify-center overflow-hidden rounded-2xl sm:mx-5 ${
                darkMode ? 'bg-[#07111f]' : 'bg-[#eef4f9]'
              }`}>
                <button
                  type="button"
                  onClick={() => {
                    const nextIndex = (selectedGalleryIndex - 1 + campusSlides.length) % campusSlides.length;
                    setSelectedGalleryIndex(nextIndex);
                    setActiveSlide(nextIndex);
                    setIsGalleryZoomed(false);
                  }}
                  aria-label="Previous image"
                  className={`absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4af37] sm:left-4 ${
                    darkMode ? 'border-white/20 bg-slate-900/80 text-white hover:bg-slate-800' : 'border-white bg-white/95 text-[#003366] hover:bg-white'
                  }`}
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsGalleryZoomed((zoomed) => !zoomed)}
                  aria-label={isGalleryZoomed ? 'Zoom out' : 'Zoom in'}
                  className={`flex h-full w-full items-center justify-center ${
                    isGalleryZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                  }`}
                >
                  <motion.img
                    key={campusSlides[selectedGalleryIndex].title}
                    src={campusSlides[selectedGalleryIndex].image}
                    alt={campusSlides[selectedGalleryIndex].title}
                    initial={{ opacity: 0.8, scale: 0.98 }}
                    animate={{ opacity: 1, scale: isGalleryZoomed ? 1.25 : 1 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="h-full w-full object-contain"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIndex = (selectedGalleryIndex + 1) % campusSlides.length;
                    setSelectedGalleryIndex(nextIndex);
                    setActiveSlide(nextIndex);
                    setIsGalleryZoomed(false);
                  }}
                  aria-label="Next image"
                  className={`absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4af37] sm:right-4 ${
                    darkMode ? 'border-white/20 bg-slate-900/80 text-white hover:bg-slate-800' : 'border-white bg-white/95 text-[#003366] hover:bg-white'
                  }`}
                >
                  <ArrowRight size={20} />
                </button>
              </div>

              <div className={`mt-3 flex shrink-0 flex-col items-start gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}>
                <div className="min-w-0">
                  <p className={`text-sm font-extrabold sm:text-base ${darkMode ? 'text-white' : 'text-[#003366]'}`}>
                    {campusSlides[selectedGalleryIndex].headline}
                  </p>
                  <p id="gallery-image-caption" className={`mt-1 max-w-4xl text-xs leading-5 sm:text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                    {campusSlides[selectedGalleryIndex].description}
                  </p>
                </div>
                <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold ${
                  darkMode ? 'border-blue-300/25 bg-blue-400/10 text-blue-200' : 'border-blue-100 bg-[#f1f7fc] text-[#0b4f8a]'
                }`}>
                  <Sparkles size={12} aria-hidden="true" />
                  {campusSlides[selectedGalleryIndex].feature}
                </span>
              </div>

              <div role="group" aria-label="All campus images" className={`flex shrink-0 gap-2 overflow-x-auto border-t px-3 py-3 sm:px-5 ${
                darkMode ? 'border-slate-700 bg-[#0b1a2c]' : 'border-slate-100 bg-[#f8fbfe]'
              }`}>
                {campusSlides.map((slide, index) => (
                  <button
                    key={slide.title}
                    type="button"
                    onClick={() => {
                      setSelectedGalleryIndex(index);
                      setActiveSlide(index);
                      setIsGalleryZoomed(false);
                    }}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={selectedGalleryIndex === index}
                    className={`h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-16 sm:w-24 ${
                      selectedGalleryIndex === index
                        ? 'border-[#d4af37] opacity-100 shadow-md'
                        : darkMode ? 'border-transparent opacity-60 hover:opacity-100' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={slide.image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LandingPage;
