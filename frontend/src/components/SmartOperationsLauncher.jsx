import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  BrainCircuit,
  Bell,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  FileSpreadsheet,
  FileText,
  FileImage,
  FolderOpen,
  Globe,
  Languages,
  Maximize,
  Minimize,
  Mic,
  MicOff,
  Moon,
  MoreVertical,
  PackageCheck,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import api from '../services/api';
import useNotifications from '../hooks/useNotifications';
import { useSmartVoice } from '../hooks/useSmartVoice';
import { useLanguage } from '../hooks/useLanguage';
import { DarkModeContext } from '../context/DarkModeContextDefinition';
import { SMART_CHAT_WORKSPACE_EVENT } from '../utils/smartChat';
import assistantCampus from '../assets/image2.png';
import assistantRobot from '../assets/smart-chat-robot.svg';

const examplePrompts = [
  'Give me a live summary of my workspace.',
  'What requests need approval right now?',
  'Show me low-stock items and recommended actions.',
  'Are there any overdue assets or lost cases?',
  'What is the most requested material this month?',
  'What should I focus on next?',
];
const requesterPrompts = [
  'Summarize my active requests and next steps.',
  'Which of my requests are waiting for approval?',
  'Do I have any requests returned for correction?',
  'How many requests have I completed?',
  'Do I have any cancelled requests?',
  'What happens after my request is approved?',
  'How does the request and issue process work?',
];
const rolePrompts = {
  Head: [
    'Summarize my department approval queue.',
    'Which requests need my decision now?',
    'Are any department assets overdue?',
    'What should I review next?',
  ],
  Storekeeper: [
    'Which assigned requests are ready for issue?',
    'Show me low-stock items that need attention.',
    'Are any issue transactions missing documents?',
    'What should I process next?',
  ],
  Clerk: [
    'Which requests need verification?',
    'Are any issue slips missing?',
    'Explain the next request handoff.',
    'What should I review next?',
  ],
  'Property Administrator': [
    'Summarize the property authorization queue.',
    'Which requests need property review?',
    'Are there unresolved lost asset cases?',
    'What should I review first?',
  ],
  Admin: [
    'Summarize system-wide operational signals.',
    'What needs administrator attention now?',
    'Show current low-stock and overdue risks.',
    'What audit activity should I review?',
  ],
};
const amharicExamplePrompts = [
  'የሥራ ቦታዬን ወቅታዊ ሁኔታ አጠቃልል።',
  'አሁን ማን ያጽድቅ የሚጠብቁ ጥያቄዎች አሉ?',
  'ዝቅተኛ ክምችት ያላቸውን ዕቃዎች እና የሚመከሩ እርምጃዎችን አሳየኝ።',
  'የዘገዩ ንብረቶች ወይም ያልተፈቱ ጉዳዮች አሉ?',
  'በብዛት የተጠየቀው ዕቃ ምንድነው?',
  'ቀጥሎ ምን ላድርግ?',
];
const amharicRequesterPrompts = [
  'ንቁ ጥያቄዎቼን እና ቀጣይ እርምጃዎቼን አጠቃልል።',
  'ከጥያቄዎቼ ውስጥ ማጽደቅ የሚጠብቁት የትኞቹ ናቸው?',
  'ለማስተካከያ የተመለሱ ጥያቄዎች አሉኝ?',
  'ስንት ጥያቄዎቼ ተጠናቀዋል?',
  'የተሰረዙ ጥያቄዎች አሉኝ?',
  'ጥያቄዬ ከጸደቀ በኋላ ምን ይከሰታል?',
  'የጥያቄ እና የእቃ አሰጣጥ ሂደቱ እንዴት ይሰራል?',
];
const amharicRolePrompts = {
  Head: ['የክፍሌን የማጽደቅ ሰልፍ አጠቃልል።', 'አሁን ውሳኔዬን የሚጠብቁ ጥያቄዎች የትኞቹ ናቸው?', 'የክፍሌ ንብረቶች ዘግይተዋል?', 'ቀጥሎ ምን መገምገም አለብኝ?'],
  Storekeeper: ['ለእቃ አሰጣጥ ዝግጁ የሆኑት የተመደቡ ጥያቄዎች የትኞቹ ናቸው?', 'ትኩረት የሚፈልጉ ዝቅተኛ ክምችት እቃዎችን አሳየኝ።', 'ሰነድ የጎደላቸው የእቃ ግብይቶች አሉ?', 'ቀጥሎ ምን ማስኬድ አለብኝ?'],
  Clerk: ['ማረጋገጥ የሚፈልጉ ጥያቄዎች የትኞቹ ናቸው?', 'የጎደሉ የእቃ ማውጫ ሰነዶች አሉ?', 'ቀጣዩን የጥያቄ ማስተላለፊያ ደረጃ አብራራ።', 'ቀጥሎ ምን መገምገም አለብኝ?'],
  'Property Administrator': ['የንብረት ፈቃድ ሰልፉን አጠቃልል።', 'የንብረት ግምገማ የሚጠብቁ ጥያቄዎች የትኞቹ ናቸው?', 'ያልተፈቱ የጠፋ ንብረት ጉዳዮች አሉ?', 'መጀመሪያ ምን መገምገም አለብኝ?'],
  Admin: ['የስርዓቱን ወቅታዊ የሥራ ምልክቶች አጠቃልል።', 'አሁን የአስተዳዳሪ ትኩረት የሚፈልገው ምንድነው?', 'ዝቅተኛ ክምችት እና የዘገዩ ስጋቶችን አሳየኝ።', 'የትኞቹን የኦዲት እንቅስቃሴዎች መገምገም አለብኝ?'],
};

const firstMessage = (data) => data?.insights?.[0] || 'No operational signals require attention.';
const historyKey = (role, userId) => `bdu-smart-chat-history:${String(role || 'user').toLowerCase().replace(/\s+/g, '-')}:${userId || 'current-user'}`;
const safeHttpUrl = (value) => {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
};
const createMessage = (role, text, extras = {}) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  role,
  text,
  createdAt: new Date().toISOString(),
  ...extras,
});
const welcomeMessage = (role) => ({
  id: `welcome-${Date.now()}`,
  role: 'assistant',
  text: role.toLowerCase() === 'requester'
    ? 'I can help with your request status, approvals, corrections, and next steps using your verified request history.'
    : `I can help with ${role.toLowerCase()} tasks using verified live workspace data. Ask about requests, approvals, stock, assets, documents, or next steps.`,
});

const loadHistory = (role, userId) => {
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey(role, userId)) || 'null');
    const history = Array.isArray(stored)
      ? stored.filter((message) => message && typeof message === 'object' && typeof message.text === 'string')
      : [];
    return history.length
      ? history.map((message, index) => ({ ...message, id: message.id || `history-${role}-${index}` }))
      : [welcomeMessage(role)];
  } catch {
    return [welcomeMessage(role)];
  }
};

export default function SmartOperationsLauncher({ role, currentUser }) {
  const [open, setOpen] = useState(false);
  const [openMode, setOpenMode] = useState('launcher');
  const [workspaceSidebarOffset, setWorkspaceSidebarOffset] = useState(0);
  const [data, setData] = useState(null);
  const [question, setQuestion] = useState('');
  const userId = currentUser?._id || currentUser?.id || currentUser?.email;
  const [messages, setMessages] = useState(() => loadHistory(role, userId));
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [composerMenuOpen, setComposerMenuOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [libraryLoadingId, setLibraryLoadingId] = useState('');
  const [responseMode, setResponseMode] = useState('standard');
  const [listening, setListening] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState('');
  const [openMessageMenuId, setOpenMessageMenuId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [workspaceNow, setWorkspaceNow] = useState(() => new Date());
  const fileInputRef = useRef(null);
  const launcherRef = useRef(null);
  const panelRef = useRef(null);
  const composerMenuRef = useRef(null);
  const notificationPanelRef = useRef(null);
  const accountMenuRef = useRef(null);
  const closeButtonRef = useRef(null);
  const dialogWasOpenRef = useRef(false);
  const restoreFocusOnCloseRef = useRef(true);
  const recognitionRef = useRef(null);
  const messagesRef = useRef(null);
  const composerRef = useRef(null);
  const { speak } = useSmartVoice();
  const { language, toggleLanguage } = useLanguage();
  const darkModeContext = useContext(DarkModeContext);
  const darkMode = Boolean(darkModeContext?.darkMode);
  const { notifications, unreadCount, loading: notificationsLoading, error: notificationsError, markRead, markAllRead } = useNotifications({ limit: 5 });
  const roleKey = String(role || '').toLowerCase().replace(/[_-]+/g, ' ').trim();
  const roleName = ({
    requester: 'Requester',
    head: 'Head',
    storekeeper: 'Storekeeper',
    clerk: 'Clerk',
    'property admin': 'Property Administrator',
    'property administrator': 'Property Administrator',
    admin: 'Admin',
    administrator: 'Admin',
  })[roleKey] || roleKey.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const suggestedPrompts = role.toLowerCase() === 'requester'
    ? language === 'am' ? amharicRequesterPrompts : requesterPrompts
    : language === 'am'
      ? amharicRolePrompts[roleName] || amharicExamplePrompts
      : rolePrompts[roleName] || examplePrompts;
  const displayName = currentUser?.name?.trim().split(/\s+/)[0] || 'there';
  const translatedRoleName = language === 'am'
    ? ({ Head: 'ኃላፊ', Storekeeper: 'የመጋዘን ሠራተኛ', Clerk: 'ጸሐፊ', 'Property Administrator': 'የንብረት አስተዳዳሪ', Admin: 'አስተዳዳሪ', Requester: 'ጠያቂ' }[roleName] || roleName)
    : roleName;
  const chatCopy = language === 'am' ? {
    assistant: 'የBDU ብልህ ረዳት',
    search: 'ጥያቄዎችን፣ ሰነዶችን፣ ክምችትን ፈልግ...',
    noResults: 'በተፈቀደልዎ የሥራ ቦታ ውስጥ የሚዛመድ መዝገብ የለም።',
    loadSearch: 'ለመፈለግ የሥራ ቦታዎን መዝገቦች ይጫኑ።',
    notifications: 'ማሳወቂያዎች',
    unread: 'ያልተነበቡ',
    loadingNotifications: 'ማሳወቂያዎች በመጫን ላይ...',
    noNotifications: 'እስካሁን ማሳወቂያ የለም።',
    markAllRead: 'ሁሉንም እንደተነበቡ ምልክት አድርግ',
    unavailableNotifications: 'ማሳወቂያዎች ለጊዜው አይገኙም።',
    switchLanguage: 'ወደ እንግሊዝኛ ቀይር',
    switchTheme: darkMode ? 'ወደ ብርሃን ሁነታ ቀይር' : 'ወደ ጨለማ ሁነታ ቀይር',
    fullscreen: isFullscreen ? 'ከሙሉ ማያ ገጽ ውጣ' : 'ሙሉ ማያ ገጽ',
    returnDashboard: 'ወደ ዳሽቦርድ ተመለስ',
    heroLabel: 'ለBDU Smart Store ብልህ ረዳትዎ',
    hello: `ሰላም፣ ${displayName}!`,
    greeting: 'ዛሬ እንዴት ልርዳዎ?',
    welcomeTitle: 'በምን ልርዳዎ?',
    requesterWelcome: 'የጥያቄዎን ሁኔታ ይመልከቱ፣ ቀጣዩን የማጽደቅ ደረጃ ይረዱ እና ለማስተካከያ የተመለሱ ጥያቄዎችን ያስተካክሉ።',
    staffWelcome: 'ስለ ቀጥታ ጥያቄዎች፣ ማጽደቆች፣ ክምችት፣ ንብረቶች፣ ሰነዶች ወይም የሚፈቀዱ እርምጃዎች ይጠይቁ።',
    requesterSnapshot: 'የእርስዎ ወቅታዊ የጥያቄ ሁኔታ',
    liveSignals: 'ወቅታዊ የሥራ ምልክቶች',
    refresh: 'ምልክቶችን አድስ',
    suggestions: 'የተጠቆሙ ጥያቄዎች',
    thinking: 'የተረጋገጠውን የሥራ መረጃ በመመርመር ላይ...',
    messagePlaceholder: 'ለBDU Smart Store ይጠይቁ...',
    attach: 'PDF፣ DOCX፣ XLSX፣ TXT፣ ምስል ወይም ድምጽ ያያይዙ (ከ15 MB በታች)',
    addMenu: 'አክል',
    addFiles: 'ፎቶዎችና ፋይሎችን አክል',
    uploadFromComputer: 'ከኮምፒውተር ላይ ስቀል',
    addFromLibrary: 'ከቤተ-መዝገብ አክል',
    browseAuthorizedFiles: 'የተፈቀዱ የሥራ ቦታ ሰነዶችን ያስሱ',
    plugins: 'ተጨማሪ መሳሪያዎች',
    deepResearch: 'ጥልቅ ጥናት',
    deepResearchDescription: 'ዝርዝር ሪፖርት',
    webSearch: 'የድር ፍለጋ',
    webSearchDescription: 'የጥያቄዎ ጽሑፍ ብቻ ወደ Brave ይላካል፤ የዳሽቦርድ መረጃ አይላክም',
    webSearchUnavailable: 'በአገልጋዩ ላይ BRAVE_SEARCH_API_KEY ያዋቅሩ',
    webSearchTitle: 'የፍለጋ ጥያቄዎ ብቻ ወደ Brave Search ይላካል፤ የዳሽቦርድ መዝገቦች አይላኩም',
    webSources: 'የድር ምንጮች',
    publicWebResults: 'የድር ፍለጋ · የሕዝብ ውጤቶች',
    thinkMode: 'አስብ',
    thinkTitle: 'መልሶች በተረጋገጠ፣ በሚና በተፈቀደ የሥራ መረጃ ላይ የተመሰረቱ ናቸው',
    thinkingDescription: 'የበለጠ ዝርዝር መልሶች',
    libraryBack: 'ተመለስ',
    librarySearch: 'የተፈቀዱ ሰነዶችን ፈልግ',
    noLibraryFiles: 'ምንም የተፈቀደ ሰነድ አልተገኘም።',
    libraryUnavailable: 'የሥራ ቦታ ሰነዶች እስኪጫኑ ይጠብቁ።',
    selectLibraryFile: 'ወደ ውይይቱ ያያይዙ',
    libraryFileTooLarge: 'ፋይሉ ከ15 MB በላይ ነው።',
    libraryFileLoading: 'ፋይሉን በመጫን ላይ...',
    startVoice: 'የድምጽ ግቤት ጀምር',
    stopVoice: 'የድምጽ ግቤት አቁም',
    secure: 'በሚና የተጠበቀ',
    verified: 'የተረጋገጡ መዝገቦች',
    university: 'ባህር ዳር ዩኒቨርሲቲ',
    providerNotice: 'AI ሲነቃ ጥያቄዎች፣ የተፈቀዱ የሥራ መረጃዎች እና የተያያዙ ፋይሎች በተዋቀረው AI አቅራቢ ይተነተናሉ።',
  } : {
    assistant: 'BDU Smart Assistant',
    search: 'Search requests, documents, stock...',
    noResults: 'No matching records in your authorized workspace.',
    loadSearch: 'Load your workspace records to search.',
    notifications: 'Notifications',
    unread: 'unread',
    loadingNotifications: 'Loading notifications...',
    noNotifications: 'No notifications yet.',
    markAllRead: 'Mark all read',
    unavailableNotifications: 'Notifications are temporarily unavailable.',
    switchLanguage: 'Switch to Amharic',
    switchTheme: darkMode ? 'Switch to light mode' : 'Switch to dark mode',
    fullscreen: isFullscreen ? 'Exit fullscreen' : 'Fullscreen',
    returnDashboard: 'Return to dashboard',
    heroLabel: 'Your AI assistant for BDU Smart Store',
    hello: `Hello, ${displayName}!`,
    greeting: 'How can I help you today?',
    welcomeTitle: 'What can I help you with?',
    requesterWelcome: 'Check your request status, understand the next approval step, and resolve returned requests.',
    staffWelcome: 'Ask about live requests, approvals, stock, assets, documents, or your next permitted action.',
    requesterSnapshot: 'Your live request snapshot',
    liveSignals: 'Live workspace signals',
    refresh: 'Refresh signals',
    suggestions: 'Suggested prompts',
    thinking: 'Thinking through the verified workspace data...',
    messagePlaceholder: 'Ask BDU Smart Store...',
    attach: 'Attach PDF, DOCX, XLSX, TXT, image, or audio (max 15 MB)',
    addMenu: 'Add',
    addFiles: 'Add photos & files',
    uploadFromComputer: 'Upload from computer',
    addFromLibrary: 'Add from library',
    browseAuthorizedFiles: 'Browse authorized workspace documents',
    plugins: 'Plugins',
    deepResearch: 'Deep research',
    deepResearchDescription: 'Get a detailed report',
    webSearch: 'Web search',
    webSearchDescription: 'Only your query goes to Brave; dashboard data is not sent',
    webSearchUnavailable: 'Configure BRAVE_SEARCH_API_KEY on the server',
    webSearchTitle: 'Only your search query is sent to Brave Search; dashboard records are not sent',
    webSources: 'Web sources',
    publicWebResults: 'Web search · public results',
    thinkMode: 'Think',
    thinkTitle: 'Answers use verified, role-authorized workspace data',
    thinkingDescription: 'For detailed answers',
    libraryBack: 'Back',
    librarySearch: 'Search authorized documents',
    noLibraryFiles: 'No authorized documents were found.',
    libraryUnavailable: 'Wait for workspace documents to finish loading.',
    selectLibraryFile: 'Attach to this conversation',
    libraryFileTooLarge: 'This file is larger than 15 MB.',
    libraryFileLoading: 'Loading file...',
    startVoice: 'Start voice input',
    stopVoice: 'Stop voice input',
    secure: 'Secure by role',
    verified: 'Verified records',
    university: 'Bahir Dar University',
    providerNotice: 'When AI is enabled, questions, authorized workspace facts, and attached files are sent to the configured AI provider for analysis.',
  };
  const connectionStatus = refreshing ? 'Syncing' : data ? 'Online' : error ? 'Unavailable' : 'Connecting';
  const connectionTone = refreshing ? 'animate-pulse bg-amber-500' : data ? 'bg-emerald-500' : error ? 'bg-rose-500' : 'animate-pulse bg-amber-500';
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const searchResults = normalizedSearch
    ? (data?.searchRecords || []).filter((record) => `${record.title || ''} ${record.subtitle || ''} ${record.searchText || ''}`.toLowerCase().includes(normalizedSearch)).slice(0, 8)
    : [];
  const normalizedLibraryQuery = libraryQuery.trim().toLowerCase();
  const libraryDocuments = (data?.searchRecords || [])
    .filter((record) => record.type === 'Document')
    .filter((record) => !normalizedLibraryQuery || `${record.title || ''} ${record.subtitle || ''} ${record.searchText || ''}`.toLowerCase().includes(normalizedLibraryQuery))
    .slice(0, 20);
  const notificationTime = (value) => value
    ? new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value))
    : '';

  useEffect(() => {
    localStorage.setItem(historyKey(role, userId), JSON.stringify(messages.slice(-40)));
  }, [messages, role, userId]);

  useEffect(() => {
    if (!open) {
      if (dialogWasOpenRef.current && restoreFocusOnCloseRef.current) {
        launcherRef.current?.querySelector('.smart-operations-trigger')?.focus();
      }
      dialogWasOpenRef.current = false;
      restoreFocusOnCloseRef.current = true;
      return undefined;
    }

    dialogWasOpenRef.current = true;
    closeButtonRef.current?.focus();
    const handleDialogKeys = (event) => {
      if (event.key === 'Escape') {
        if (composerMenuOpen) {
          setComposerMenuOpen(false);
          setLibraryOpen(false);
          return;
        }
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = panelRef.current?.querySelectorAll(
        'button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="file"]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (openMode === 'workspace') return;
      if (!focusable?.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleDialogKeys);
    return () => {
      document.removeEventListener('keydown', handleDialogKeys);
    };
  }, [open, openMode, composerMenuOpen]);

  useEffect(() => {
    const messageList = messagesRef.current;
    if (messageList) messageList.scrollTop = messageList.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    const timer = window.setInterval(() => setWorkspaceNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(document.fullscreenElement === panelRef.current);
    document.addEventListener('fullscreenchange', syncFullscreenState);
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, []);

  useEffect(() => {
    if (!notificationsOpen && !accountMenuOpen && !composerMenuOpen) return undefined;
    const closeMenusOutside = (event) => {
      if (notificationsOpen && !notificationPanelRef.current?.contains(event.target)) setNotificationsOpen(false);
      if (accountMenuOpen && !accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
      if (composerMenuOpen && !composerMenuRef.current?.contains(event.target)) {
        setComposerMenuOpen(false);
        setLibraryOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeMenusOutside);
    return () => document.removeEventListener('pointerdown', closeMenusOutside);
  }, [notificationsOpen, accountMenuOpen, composerMenuOpen]);

  const resizeComposer = () => {
    const composer = composerRef.current;
    if (!composer) return;
    composer.style.height = 'auto';
    composer.style.height = `${Math.min(composer.scrollHeight, 120)}px`;
  };

  const handleQuestionKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const loadInsights = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await api.get('/smart-operations');
      setData(response.data.data);
      setError('');
    } catch (requestError) {
      setError(requestError.userMessage || requestError.response?.data?.message || 'Smart Operations is unavailable.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const toggleWorkspaceFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (panelRef.current?.requestFullscreen) await panelRef.current.requestFullscreen();
      else setError('Fullscreen mode is not supported in this browser.');
    } catch {
      setError('Fullscreen mode could not be opened. Check your browser permissions and try again.');
    }
  };

  const markNotificationRead = async (notificationId) => {
    try {
      await markRead(notificationId);
    } catch (requestError) {
      setError(requestError.userMessage || requestError.response?.data?.message || 'Could not update this notification.');
    }
  };

  const markNotificationsRead = async () => {
    try {
      await markAllRead();
    } catch (requestError) {
      setError(requestError.userMessage || requestError.response?.data?.message || 'Could not update notifications.');
    }
  };

  const selectSearchResult = (record) => {
    setSearchTerm('');
    void ask(record.prompt, null);
  };

  const selectLibraryDocument = (record) => {
    void attachLibraryDocument(record);
  };

  const chooseResponseMode = (mode) => {
    setResponseMode(mode);
    setComposerMenuOpen(false);
    setLibraryOpen(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const handleUploadShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'u') {
        event.preventDefault();
        setComposerMenuOpen(false);
        setLibraryOpen(false);
        fileInputRef.current?.click();
      }
    };
    document.addEventListener('keydown', handleUploadShortcut);
    return () => document.removeEventListener('keydown', handleUploadShortcut);
  }, [open]);

  useEffect(() => {
    const openWorkspace = () => {
      const sidebars = [...document.querySelectorAll('aside')]
        .map((sidebar) => ({ sidebar, bounds: sidebar.getBoundingClientRect() }))
        .filter(({ sidebar, bounds }) => (
          window.getComputedStyle(sidebar).display !== 'none'
          && bounds.left <= 1
          && bounds.width > 0
          && bounds.height > 100
          && bounds.right < window.innerWidth * 0.6
        ));
      const sidebarOffset = window.matchMedia('(min-width: 768px)').matches
        ? Math.max(0, ...sidebars.map(({ bounds }) => bounds.right))
        : 0;

      setWorkspaceSidebarOffset(sidebarOffset);
      setOpenMode('workspace');
      setOpen(true);
      void loadInsights();
    };

    window.addEventListener(SMART_CHAT_WORKSPACE_EVENT, openWorkspace);
    return () => window.removeEventListener(SMART_CHAT_WORKSPACE_EVENT, openWorkspace);
  }, [loadInsights]);

  useEffect(() => {
    if (!open || openMode !== 'workspace') return undefined;
    const closeOnSidebarNavigation = (event) => {
      const sidebarItem = event.target.closest('aside a, aside button');
      if (!sidebarItem) return;
      const label = (sidebarItem.getAttribute('aria-label') || sidebarItem.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (label === 'Smart Chat') return;
      restoreFocusOnCloseRef.current = false;
      setComposerMenuOpen(false);
      setLibraryOpen(false);
      setOpen(false);
      setOpenMode('launcher');
    };
    document.addEventListener('click', closeOnSidebarNavigation);
    return () => document.removeEventListener('click', closeOnSidebarNavigation);
  }, [open, openMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadInsights(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadInsights]);

  useEffect(() => {
    if (!open || openMode !== 'workspace') return undefined;
    const timer = window.setInterval(() => { void loadInsights(); }, 60000);
    return () => window.clearInterval(timer);
  }, [open, openMode, loadInsights]);

  const ask = async (promptText, selectedAttachment = attachment) => {
    const trimmedPrompt = promptText.trim();
    if (!trimmedPrompt && !selectedAttachment) return;

    const displayText = trimmedPrompt || `Please review this attachment: ${selectedAttachment.name}`;
    setMessages((current) => [...current, createMessage('user', displayText, { attachment: selectedAttachment })]);
    setQuestion('');
    setAttachment(null);
    setLoading(true);

    try {
      if (selectedAttachment?.file) {
        const formData = new FormData();
        formData.append('file', selectedAttachment.file);
        formData.append('question', trimmedPrompt || 'Review this file and explain its relevant verified context and recommended next action for my role.');
        formData.append('responseMode', responseMode);
        const response = await api.post('/ai/operations/multimodal', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        const answer = response.data.answer || 'No multimodal response was returned.';
        setMessages((current) => [...current, createMessage('assistant', answer, {
          mode: response.data.mode,
          model: response.data.model,
          responseMode: response.data.responseMode,
          sources: response.data.sources,
        })]);
        speak(answer);
        return;
      }
      if (selectedAttachment) {
        setMessages((current) => [...current, createMessage('assistant', 'This saved conversation no longer has the original file. Attach it again to analyze its contents.')]);
        return;
      }
      const response = await api.post('/ai/operations', { question: trimmedPrompt, responseMode });
      const answer = response.data.answer || 'I could not find a verified answer for that request right now.';
      setMessages((current) => [...current, createMessage('assistant', answer, {
        mode: response.data.mode,
        model: response.data.model,
        responseMode: response.data.responseMode,
        sources: response.data.sources,
      })]);
      speak(answer);
    } catch (requestError) {
      const message = requestError.userMessage || requestError.response?.data?.message || 'The Smart Operations assistant is unavailable.';
      setMessages((current) => [...current, createMessage('assistant', message)]);
    } finally {
      setLoading(false);
    }
  };

  const setValidatedAttachment = (file) => {
    if (file.size > 15 * 1024 * 1024) {
      setError('Attachments must be 15 MB or smaller.');
      return false;
    }
    const extension = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
    const supportedExtensions = ['.pdf', '.docx', '.xlsx', '.txt', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.wav', '.mp3', '.m4a', '.mp4', '.webm', '.ogg'];
    const supportedMimeType = file.type.startsWith('image/')
      || file.type.startsWith('audio/')
      || ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain'].includes(file.type);
    if (!supportedExtensions.includes(extension) || !supportedMimeType) {
      setError('Attach a PDF, DOCX, XLSX, TXT, PNG, JPG, GIF, WEBP, or supported audio file.');
      return false;
    }
    const nextAttachment = { file, name: file.name, type: file.type, size: file.size };
    setError('');
    setAttachment(nextAttachment);
    return true;
  };

  const handleAttachment = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) setValidatedAttachment(file);
  };

  const attachLibraryDocument = async (record) => {
    if (record.fileSize > 15 * 1024 * 1024) {
      setError(chatCopy.libraryFileTooLarge);
      return;
    }

    setLibraryLoadingId(record.id);
    setError('');
    try {
      const response = await api.get(`/documents/${encodeURIComponent(record.id)}/download`, { responseType: 'blob' });
      const file = new File([response.data], record.title, {
        type: record.fileType || response.data.type || '',
      });
      if (setValidatedAttachment(file)) {
        setComposerMenuOpen(false);
        setLibraryOpen(false);
        setLibraryQuery('');
      }
    } catch (requestError) {
      setError(requestError.userMessage || requestError.response?.data?.message || 'The selected workspace document could not be loaded.');
    } finally {
      setLibraryLoadingId('');
    }
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'am' ? 'am-ET' : navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => setQuestion((current) => `${current} ${event.results[0][0].transcript}`.trim());
    recognition.onerror = () => setError('Voice input could not be captured. Please try again.');
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await ask(question);
  };

  const clearHistory = () => {
    const fresh = [welcomeMessage(role)];
    localStorage.removeItem(historyKey(role, userId));
    setMessages(fresh);
    setQuestion('');
    setAttachment(null);
  };

  const formatMessageTime = (message) => message.createdAt ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(message.createdAt)) : '';

  const attention = data?.attention;
  const requesterCounts = data?.requestCounts || {};
  const isRequester = roleKey === 'requester';
  const quickStats = isRequester
    ? [
      { label: 'Active requests', value: requesterCounts.active || 0, tone: 'text-blue-700' },
      { label: 'Awaiting approval', value: requesterCounts.awaitingApproval || 0, tone: 'text-amber-700' },
    ]
    : roleName === 'Head'
      ? [
        { label: 'Pending approvals', value: attention?.pendingApprovals || 0, tone: 'text-blue-700' },
        { label: 'Overdue assets', value: attention?.overdueAssets || 0, tone: 'text-rose-700' },
      ]
      : roleName === 'Storekeeper'
        ? [
          { label: 'Low-stock items', value: attention?.lowStock || 0, tone: 'text-amber-700' },
          { label: 'Active requests', value: attention?.pendingRequests || 0, tone: 'text-blue-700' },
        ]
        : roleName === 'Clerk'
          ? [
            { label: 'Needs documentation', value: attention?.transactionsNeedingDocumentation || 0, tone: 'text-amber-700' },
            { label: 'Active requests', value: attention?.pendingRequests || 0, tone: 'text-blue-700' },
          ]
          : roleName === 'Property Administrator'
            ? [
              { label: 'Authorization queue', value: attention?.pendingApprovals || 0, tone: 'text-blue-700' },
              { label: 'Lost asset cases', value: attention?.unresolvedLostAssets || 0, tone: 'text-rose-700' },
            ]
            : [
              { label: 'Operational signals', value: attention?.total || 0, tone: 'text-blue-700' },
              { label: 'Low-stock items', value: attention?.lowStock || 0, tone: 'text-amber-700' },
            ];

  const recordFeedback = (messageId, index, value) => {
    const targetId = messageId || `${role}-${index}`;
    setMessages((current) => current.map((message, messageIndex) => {
      const currentId = message.id || `${message.role}-${messageIndex}`;
      return currentId === targetId
        ? { ...message, feedback: message.feedback === value ? '' : value }
        : message;
    }));
  };

  const copyMessage = async (message, messageId) => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedMessageId(messageId);
      window.setTimeout(() => setCopiedMessageId(''), 1500);
    } catch {
      setError('Could not copy this answer. Check your browser clipboard permission.');
    }
  };

  const retryMessage = (messageIndex) => {
    const previousQuestion = messages.slice(0, messageIndex).reverse().find((message) => message.role === 'user');
    setOpenMessageMenuId('');
    if (!previousQuestion) {
      setError('There is no earlier question to retry.');
      return;
    }
    if (previousQuestion.attachment && !previousQuestion.attachment.file) {
      setError('The original attachment is no longer available. Attach the file again before regenerating its answer.');
      return;
    }
    void ask(previousQuestion.text, previousQuestion.attachment || null);
  };

  return (
    <div
      ref={launcherRef}
      style={{ '--smart-operations-sidebar-offset': `${workspaceSidebarOffset}px` }}
      className={`smart-operations-launcher ${open ? 'is-open' : ''} ${open && openMode === 'workspace' ? 'is-workspace' : ''}`}
    >
      {open ? (
        <>
        <button type="button" className="smart-operations-backdrop" onClick={() => setOpen(false)} aria-label="Close BDU Smart Assistant" tabIndex={-1} />
        <section
          ref={panelRef}
          className={`smart-operations-panel ${openMode === 'workspace' ? 'is-workspace-panel' : ''} ${openMode === 'workspace' && darkMode ? 'is-dark' : ''}`}
          role="dialog"
          aria-modal={openMode !== 'workspace'}
          aria-labelledby="smart-operations-title"
        >
          <header className="smart-operations-header">
            <div className="flex min-w-0 items-center gap-2">
              <span className="smart-operations-avatar"><img src={assistantRobot} alt="" aria-hidden="true" /></span>
              <div className="min-w-0">
                <b id="smart-operations-title" className="block truncate text-[12px]">{chatCopy.assistant}</b>
                <span className="flex items-center gap-1 text-[9px] text-slate-500"><i className={`h-1.5 w-1.5 rounded-full ${connectionTone}`} />{connectionStatus} · {language === 'am' ? 'የተረጋገጠ የሥራ እገዛ' : 'verified workspace help'} · {translatedRoleName}</span>
              </div>
            </div>
            {openMode === 'workspace' && (
              <div className="smart-operations-search-shell">
                <form
                  className="smart-operations-search"
                  role="search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (searchResults[0]) selectSearchResult(searchResults[0]);
                    else if (normalizedSearch) setError(chatCopy.noResults);
                  }}
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <input
                    value={searchTerm}
                    onChange={(event) => { setSearchTerm(event.target.value); setError(''); }}
                    placeholder={chatCopy.search}
                    aria-label="Search authorized workspace records"
                  />
                  <kbd>Enter</kbd>
                </form>
                {normalizedSearch && (
                  <div className="smart-operations-search-results">
                    {searchResults.length ? searchResults.map((record) => (
                      <button key={`${record.type}-${record.id}`} type="button" onClick={() => selectSearchResult(record)}>
                        <span className="smart-operations-search-type">{record.type}</span>
                        <span className="min-w-0 flex-1">
                          <b className="block truncate">{record.title}</b>
                          <small className="block truncate">{record.subtitle}</small>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    )) : (
                      <p>{data ? chatCopy.noResults : chatCopy.loadSearch}</p>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="flex shrink-0 items-center gap-1">
              {openMode === 'workspace' && (
                <>
                  <div className="smart-operations-workspace-clock">
                    <CalendarClock className="h-4 w-4" />
                    <span><b>{notificationTime(workspaceNow)}</b><small>{workspaceNow.toLocaleDateString(language === 'am' ? 'am-ET' : undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</small></span>
                  </div>
                  <div className="smart-operations-header-menu" ref={notificationPanelRef}>
                    <button
                      type="button"
                      onClick={() => { setNotificationsOpen((current) => !current); setAccountMenuOpen(false); }}
                      className="smart-operations-header-action smart-operations-header-menu-button"
                      aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                      aria-expanded={notificationsOpen}
                      title="Notifications"
                    >
                      <Bell className="h-4 w-4" />
                      {unreadCount > 0 && <span className="smart-operations-notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
                    </button>
                    {notificationsOpen && (
                      <div className="smart-operations-header-popover smart-operations-notifications">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5">
                          <b>{chatCopy.notifications}</b><span>{unreadCount} {chatCopy.unread}</span>
                        </div>
                        {notificationsError ? (
                            <p className="px-3 py-4 text-rose-700">{chatCopy.unavailableNotifications}</p>
                        ) : notificationsLoading && !notifications.length ? (
                            <p className="px-3 py-4">{chatCopy.loadingNotifications}</p>
                        ) : notifications.length ? notifications.slice(0, 5).map((notification) => (
                          <button
                            key={notification._id}
                            type="button"
                            onClick={() => { if (!notification.read) void markNotificationRead(notification._id); }}
                            className={`smart-operations-notification-item ${notification.read ? '' : 'is-unread'}`}
                          >
                            <span className={`smart-operations-notification-dot ${notification.read ? '' : 'is-unread'}`} />
                            <span className="min-w-0 flex-1">
                              <b className="block truncate">{notification.title || 'BDU Store update'}</b>
                              <small className="mt-0.5 block line-clamp-2">{notification.message || 'An update is available.'}</small>
                            </span>
                            <time>{notificationTime(notification.createdAt)}</time>
                          </button>
                        )) : (
                          <p className="px-3 py-4">{chatCopy.noNotifications}</p>
                        )}
                        <div className="flex justify-end border-t border-slate-100 px-3 py-2">
                          <button type="button" onClick={() => void markNotificationsRead()} disabled={!unreadCount} className="text-[10px] font-bold text-blue-700 disabled:opacity-40">{chatCopy.markAllRead}</button>
                        </div>
                      </div>
                    )}
                  </div>
                  <button type="button" onClick={toggleLanguage} className="smart-operations-header-action smart-operations-header-menu-button" aria-label={chatCopy.switchLanguage} title={chatCopy.switchLanguage}>
                    <Languages className="h-4 w-4" /><span className="smart-operations-language-label">{language === 'am' ? 'አማ' : 'EN'}</span>
                  </button>
                  <button type="button" onClick={() => darkModeContext?.toggleDarkMode?.()} className="smart-operations-header-action smart-operations-header-menu-button" aria-label={chatCopy.switchTheme} title={chatCopy.switchTheme}>
                    {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </button>
                  <button type="button" onClick={() => void toggleWorkspaceFullscreen()} className="smart-operations-header-action smart-operations-header-menu-button" aria-label={chatCopy.fullscreen} title={chatCopy.fullscreen}>
                    {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
                  </button>
                  <div className="smart-operations-header-menu" ref={accountMenuRef}>
                    <button
                      type="button"
                      onClick={() => { setAccountMenuOpen((current) => !current); setNotificationsOpen(false); }}
                      className="smart-operations-account-button"
                      aria-label="Account menu"
                      aria-expanded={accountMenuOpen}
                    >
                      <span>{displayName.slice(0, 1).toUpperCase()}</span>
                      <small>{roleName}</small>
                    </button>
                    {accountMenuOpen && (
                      <div className="smart-operations-header-popover smart-operations-account-menu">
                        <b className="block truncate">{currentUser?.name || 'BDU account'}</b>
                        <small className="mt-1 block">{translatedRoleName} · {language === 'am' ? 'የሥራ ቦታ' : 'workspace'}</small>
                        <button type="button" onClick={() => setOpen(false)}>{chatCopy.returnDashboard}</button>
                      </div>
                    )}
                  </div>
                </>
              )}
              <button type="button" onClick={clearHistory} className="smart-operations-header-action" aria-label="Clear chat history" title="Clear chat history"><Trash2 className="h-3.5 w-3.5" /></button>
              <button ref={closeButtonRef} type="button" onClick={() => setOpen(false)} className="smart-operations-header-action" aria-label="Close Smart Operations" title="Close chat"><X className="h-4 w-4" /></button>
            </div>
          </header>

          <div className="smart-operations-hero">
            <img src={assistantCampus} alt="" aria-hidden="true" />
            <div className="smart-operations-hero-shade" />
            <div className="smart-operations-hero-content">
              <span className="smart-operations-bot"><img src={assistantRobot} alt="BDU Smart Store assistant robot" /></span>
              <div>
                <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-100"><Sparkles className="h-3 w-3" /> {chatCopy.heroLabel}</p>
                <h2 className="mt-1 text-lg font-black tracking-tight text-white sm:text-xl">{chatCopy.hello}</h2>
                <p className="mt-1 text-[11px] font-semibold text-blue-50">{chatCopy.greeting}</p>
              </div>
            </div>
          </div>

          <div className="smart-operations-welcome">
            <span className="smart-operations-welcome-icon"><Sparkles className="h-4 w-4" /></span>
            <div><b className="block text-[10px] text-slate-800">{chatCopy.welcomeTitle}</b><p className="mt-1 text-[9px] leading-4 text-slate-500">{isRequester ? chatCopy.requesterWelcome : chatCopy.staffWelcome}</p></div>
          </div>

          {error && (
            <div className="mt-3 flex gap-2 rounded-lg bg-red-50 p-2 text-[9px] leading-4 text-red-700">
              <CircleAlert className="h-3 w-3 shrink-0" />
              {error}
            </div>
          )}
          {data && (
              <div className="smart-operations-snapshot mt-3 rounded-xl border border-blue-100 bg-white/80 p-2.5">
                <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wide text-blue-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {isRequester ? chatCopy.requesterSnapshot : chatCopy.liveSignals}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {quickStats.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-gradient-to-br from-white to-blue-50/70 px-3 py-2">
                      <span className="min-w-0 text-[9px] font-semibold text-slate-600">{item.label}</span>
                      <b className={`text-lg font-black ${item.tone}`}>{item.value}</b>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[9px] leading-4 text-slate-600">{firstMessage(data)}</p>
                {!isRequester && data.reorderRecommendations?.[0] && (
                  <div className="mt-2 flex gap-2 rounded-lg bg-emerald-50 px-2.5 py-2 text-[9px] leading-4 text-emerald-900">
                    <PackageCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <b>{data.reorderRecommendations[0].item}</b> is below reorder level. Suggested order: {data.reorderRecommendations[0].recommendedOrder}.
                    </span>
                  </div>
                )}
              </div>
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void loadInsights()}
              disabled={refreshing}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-[9px] font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              {chatCopy.refresh}
            </button>
          </div>

          <div className="smart-operations-prompts mt-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-600">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              {chatCopy.suggestions}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  className="rounded-full border border-blue-200 bg-white px-2.5 py-1.5 text-[9px] font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div ref={messagesRef} className="smart-operations-messages" aria-live="polite">
            {messages.map((message, index) => {
              const messageId = message.id || `${message.role}-${index}`;
              const attachmentExtension = message.attachment?.name?.split('.').pop()?.toLowerCase();
              const AttachmentIcon = ['pdf', 'docx', 'txt'].includes(attachmentExtension)
                ? FileText
                : attachmentExtension === 'xlsx'
                  ? FileSpreadsheet
                  : message.attachment?.type?.startsWith('audio/')
                    ? AudioLines
                    : FileImage;
              return (
                <div key={messageId} className={`smart-operations-message-group smart-operations-message-group-${message.role}`}>
                  <div className={`smart-operations-message ${message.role === 'assistant' ? 'smart-operations-message-assistant' : 'smart-operations-message-user'}`}>
                    {message.text}
                    {message.attachment && <span className="mt-1 flex items-center gap-1 text-[9px] opacity-75"><AttachmentIcon className="h-3 w-3" />{message.attachment.name}</span>}
                    {message.role === 'assistant' && message.mode && <span className="smart-operations-answer-source">{message.responseMode === 'web-search' || message.mode === 'public-web-search' ? chatCopy.publicWebResults : message.mode.startsWith('ai-') ? 'AI · authorized workspace data' : 'Verified workspace guidance'}</span>}
                    {message.role === 'assistant' && Array.isArray(message.sources) && message.sources.length > 0 && (
                      <div className="smart-operations-web-sources">
                        <b>{chatCopy.webSources}</b>
                        {message.sources.map((source, sourceIndex) => {
                          const url = safeHttpUrl(source?.url);
                          return url ? <a key={`${url}-${sourceIndex}`} href={url} target="_blank" rel="noopener noreferrer">{typeof source.title === 'string' ? source.title : url}</a> : null;
                        })}
                      </div>
                    )}
                    {formatMessageTime(message) && <span className="smart-operations-message-time">{formatMessageTime(message)}</span>}
                  </div>
                  {message.role === 'assistant' && (
                    <div className="smart-operations-message-actions">
                      <button type="button" onClick={() => recordFeedback(message.id, index, 'helpful')} aria-pressed={message.feedback === 'helpful'} className={`smart-operations-message-action ${message.feedback === 'helpful' ? 'is-selected' : ''}`} title="Mark this answer helpful">
                        <ThumbsUp className="h-3.5 w-3.5" /> Helpful
                      </button>
                      <button type="button" onClick={() => recordFeedback(message.id, index, 'not-helpful')} aria-pressed={message.feedback === 'not-helpful'} className={`smart-operations-message-action ${message.feedback === 'not-helpful' ? 'is-selected' : ''}`} title="Mark this answer not helpful">
                        <ThumbsDown className="h-3.5 w-3.5" /> Not helpful
                      </button>
                      <button type="button" onClick={() => void copyMessage(message, messageId)} className="smart-operations-message-action" title="Copy answer">
                        {copiedMessageId === messageId ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedMessageId === messageId ? 'Copied' : 'Copy'}
                      </button>
                      <div className="relative">
                        <button type="button" onClick={() => setOpenMessageMenuId((current) => current === messageId ? '' : messageId)} aria-haspopup="menu" aria-expanded={openMessageMenuId === messageId} aria-label="More answer actions" className="smart-operations-message-action smart-operations-more-action">
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                        {openMessageMenuId === messageId && (
                          <div role="menu" className="absolute bottom-full right-0 z-10 mb-1 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                            <button type="button" role="menuitem" onClick={() => retryMessage(index)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[10px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-800">
                              <RotateCcw className="h-3.5 w-3.5" /> Regenerate answer
                            </button>
                          </div>
                        )}
                      </div>
                      {message.feedback && <span className="basis-full px-1 text-[9px] text-emerald-700" role="status">Thanks for your feedback.</span>}
                    </div>
                  )}
                </div>
              );
            })}
            {loading && (
              <div className="rounded-lg bg-white p-2 text-[10px] text-slate-500 ring-1 ring-slate-200">
                {chatCopy.thinking}
              </div>
            )}
          </div>

          {attachment && <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[9px] text-emerald-800"><span className="flex min-w-0 items-center gap-1.5 truncate">{attachment.type?.startsWith('audio/') ? <AudioLines className="h-3.5 w-3.5 shrink-0" /> : ['pdf', 'docx', 'txt'].includes(attachment.name.split('.').pop()?.toLowerCase()) ? <FileText className="h-3.5 w-3.5 shrink-0" /> : attachment.name.toLowerCase().endsWith('.xlsx') ? <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" /> : <FileImage className="h-3.5 w-3.5 shrink-0" />}{attachment.name}<span className="shrink-0 opacity-70">· {Math.ceil(attachment.size / 1024)} KB</span></span><button type="button" onClick={() => setAttachment(null)} className="shrink-0 rounded p-1 hover:bg-emerald-100" aria-label="Remove attachment"><X className="h-3 w-3" /></button></div>}

          <div ref={composerMenuRef} className="smart-operations-composer-shell">
            <form onSubmit={handleSubmit} className="smart-operations-composer">
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.xlsx,.txt,.png,.jpg,.jpeg,.gif,.webp,.wav,.mp3,.m4a,.mp4,.webm,.ogg" onChange={handleAttachment} className="hidden" />
              <button
                type="button"
                onClick={() => {
                  setComposerMenuOpen((current) => !current);
                  setLibraryOpen(false);
                }}
                className="smart-operations-composer-action"
                aria-label={chatCopy.addMenu}
                aria-expanded={composerMenuOpen}
                aria-haspopup="dialog"
                title={chatCopy.addMenu}
              >
                <Plus className="h-5 w-5" />
              </button>
              <textarea
                ref={composerRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onInput={resizeComposer}
                onKeyDown={handleQuestionKeyDown}
                rows="1"
                placeholder={chatCopy.messagePlaceholder}
                aria-label="Ask Smart Operations"
                maxLength={3000}
                className="smart-operations-input min-w-0 flex-1"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => chooseResponseMode(responseMode === 'standard' ? 'thinking' : 'standard')}
                className={`smart-operations-think ${responseMode !== 'standard' ? 'is-active' : ''}`}
                title={responseMode === 'web-search' ? chatCopy.webSearchTitle : chatCopy.thinkTitle}
                aria-pressed={responseMode !== 'standard'}
              >
                <BrainCircuit className="h-4 w-4" aria-hidden="true" />
                <span>{responseMode === 'deep-research' ? chatCopy.deepResearch : responseMode === 'web-search' ? chatCopy.webSearch : chatCopy.thinkMode}</span>
              </button>
              <button type="button" onClick={toggleListening} className={`smart-operations-composer-action ${listening ? 'is-listening' : ''}`} aria-label={listening ? chatCopy.stopVoice : chatCopy.startVoice} title={listening ? chatCopy.stopVoice : chatCopy.startVoice}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</button>
              <button
                type={question.trim() || attachment ? 'submit' : 'button'}
                onClick={question.trim() || attachment ? undefined : toggleListening}
                disabled={loading}
                className="smart-operations-submit"
                aria-label={question.trim() || attachment ? 'Send question' : listening ? chatCopy.stopVoice : chatCopy.startVoice}
                title={question.trim() || attachment ? 'Send question' : listening ? chatCopy.stopVoice : chatCopy.startVoice}
              >
                {question.trim() || attachment ? <Send className="h-4 w-4" /> : <AudioLines className="h-5 w-5" />}
              </button>
            </form>
            {composerMenuOpen && (
              <div className="smart-operations-add-menu" role="dialog" aria-label={chatCopy.addMenu}>
                {libraryOpen ? (
                  <>
                    <div className="smart-operations-add-menu-title">
                      <button type="button" onClick={() => { setLibraryOpen(false); setLibraryQuery(''); }} aria-label={chatCopy.libraryBack} title={chatCopy.libraryBack}><ChevronLeft className="h-4 w-4" /></button>
                      <b>{chatCopy.addFromLibrary}</b>
                    </div>
                    <label className="smart-operations-library-search">
                      <Search className="h-4 w-4" aria-hidden="true" />
                      <input value={libraryQuery} onChange={(event) => setLibraryQuery(event.target.value)} placeholder={chatCopy.librarySearch} aria-label={chatCopy.librarySearch} />
                    </label>
                    <div className="smart-operations-library-results">
                      {data ? libraryDocuments.length ? libraryDocuments.map((record) => (
                        <button
                          key={record.id}
                          type="button"
                          onClick={() => selectLibraryDocument(record)}
                          disabled={libraryLoadingId !== '' || record.fileSize > 15 * 1024 * 1024}
                          title={record.fileSize > 15 * 1024 * 1024 ? chatCopy.libraryFileTooLarge : chatCopy.selectLibraryFile}
                        >
                          <FileText className="h-4 w-4 shrink-0" />
                          <span className="min-w-0 flex-1"><b className="block truncate">{record.title}</b><small className="block truncate">{libraryLoadingId === record.id ? chatCopy.libraryFileLoading : record.fileSize > 15 * 1024 * 1024 ? chatCopy.libraryFileTooLarge : record.subtitle || chatCopy.selectLibraryFile}</small></span>
                          <ChevronRight className="h-4 w-4 shrink-0" />
                        </button>
                      )) : <p>{chatCopy.noLibraryFiles}</p> : <p>{chatCopy.libraryUnavailable}</p>}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="smart-operations-add-menu-heading">{chatCopy.addMenu}</p>
                    <button type="button" className="smart-operations-add-menu-item" onClick={() => { setComposerMenuOpen(false); fileInputRef.current?.click(); }}>
                      <Paperclip className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="min-w-0 flex-1"><b>{chatCopy.addFiles}</b><small>{chatCopy.uploadFromComputer}</small></span>
                      <kbd>Ctrl+U</kbd>
                    </button>
                    <button type="button" className="smart-operations-add-menu-item" onClick={() => { setLibraryOpen(true); setLibraryQuery(''); }}>
                      <FolderOpen className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="min-w-0 flex-1"><b>{chatCopy.addFromLibrary}</b><small>{chatCopy.browseAuthorizedFiles}</small></span>
                    </button>
                    <p className="smart-operations-add-menu-heading">{chatCopy.plugins}</p>
                    <button type="button" className="smart-operations-add-menu-item" aria-pressed={responseMode === 'deep-research'} onClick={() => chooseResponseMode(responseMode === 'deep-research' ? 'standard' : 'deep-research')}>
                      <Sparkles className="h-4 w-4 shrink-0 text-sky-600" />
                      <span className="min-w-0 flex-1"><b>{chatCopy.deepResearch}</b><small>{chatCopy.deepResearchDescription}</small></span>
                      {responseMode === 'deep-research' && <Check className="h-4 w-4 text-blue-700" />}
                    </button>
                    <button
                      type="button"
                      className={`smart-operations-add-menu-item ${data?.webSearchAvailable ? '' : 'is-unavailable'}`}
                      disabled={!data?.webSearchAvailable}
                      aria-pressed={responseMode === 'web-search'}
                      title={data?.webSearchAvailable ? chatCopy.webSearchTitle : chatCopy.webSearchUnavailable}
                      onClick={() => chooseResponseMode(responseMode === 'web-search' ? 'standard' : 'web-search')}
                    >
                      <Globe className="h-4 w-4 shrink-0 text-sky-500" />
                      <span className="min-w-0 flex-1"><b>{chatCopy.webSearch}</b><small>{data?.webSearchAvailable ? chatCopy.webSearchDescription : chatCopy.webSearchUnavailable}</small></span>
                      {responseMode === 'web-search' && <Check className="h-4 w-4 text-blue-700" />}
                    </button>
                    <button type="button" className="smart-operations-add-menu-item" aria-pressed={responseMode === 'thinking'} onClick={() => chooseResponseMode(responseMode === 'thinking' ? 'standard' : 'thinking')}>
                      <BrainCircuit className="h-4 w-4 shrink-0 text-slate-700" />
                      <span className="min-w-0 flex-1"><b>{chatCopy.thinkMode}</b><small>{chatCopy.thinkingDescription}</small></span>
                      {responseMode === 'thinking' && <Check className="h-4 w-4 text-blue-700" />}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <p className="mt-3 flex items-center justify-center gap-2 text-[9px] text-slate-500"><span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-blue-700" />{chatCopy.secure}</span><span className="text-slate-300">|</span><span>{chatCopy.verified}</span><span className="text-slate-300">|</span><span>{chatCopy.university}</span></p>
          {openMode === 'workspace' && <p className="mt-1 text-center text-[8px] leading-4 text-slate-400">{chatCopy.providerNotice}</p>}
        </section>
        </>
      ) : (
        <button
          type="button"
          onClick={() => { setOpenMode('launcher'); setOpen(true); }}
          className="smart-operations-trigger"
          aria-label="Open Smart Operations"
          title="Open Smart Operations"
        >
          <BrainCircuit className="h-4 w-4" />
          <span>Smart chat</span>
          <ChevronRight className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
