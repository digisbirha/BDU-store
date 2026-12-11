import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  BrainCircuit,
  ChevronRight,
  CircleAlert,
  FileImage,
  Mic,
  MicOff,
  Paperclip,
  PackageCheck,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useSmartVoice } from '../hooks/useSmartVoice';
import { useLanguage } from '../hooks/useLanguage';

const signalCards = [
  ['pendingApprovals', 'approvals', 'text-blue-800', 'bg-blue-50'],
  ['delayedWorkflows', 'delayed workflows', 'text-orange-800', 'bg-orange-50'],
  ['overdueAssets', 'overdue assets', 'text-red-800', 'bg-red-50'],
  ['unresolvedLostAssets', 'lost cases', 'text-violet-800', 'bg-violet-50'],
];
const requesterSignalCards = [
  ['active', 'active requests', 'text-blue-800', 'bg-blue-50'],
  ['awaitingApproval', 'waiting approval', 'text-orange-800', 'bg-orange-50'],
  ['returnedForCorrection', 'returned for correction', 'text-red-800', 'bg-red-50'],
  ['completed', 'completed requests', 'text-emerald-800', 'bg-emerald-50'],
];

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

const firstMessage = (data) => data?.insights?.[0] || 'No operational signals require attention.';
const historyKey = (role) => `bdu-smart-chat-history:${String(role || 'user').toLowerCase().replace(/\s+/g, '-')}`;
const welcomeMessage = (role) => ({
  role: 'assistant',
  text: role.toLowerCase() === 'requester'
    ? 'I’m your BDU Smart Assistant. Ask about your request status, approvals, corrections, or what to do next. I will answer from your verified request history.'
    : `I’m your BDU Smart Assistant for ${role}. Ask about your requests, approvals, stock, assets, documents, or next action. I will answer from verified live workspace data.`,
});

const loadHistory = (role) => {
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey(role)) || 'null');
    return Array.isArray(stored) && stored.length ? stored : [welcomeMessage(role)];
  } catch {
    return [welcomeMessage(role)];
  }
};

export default function SmartOperationsLauncher({ role }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState(() => loadHistory(role));
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [listening, setListening] = useState(false);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const messagesRef = useRef(null);
  const composerRef = useRef(null);
  const { speak } = useSmartVoice();
  const { language } = useLanguage();
  const suggestedPrompts = role.toLowerCase() === 'requester' ? requesterPrompts : examplePrompts;

  useEffect(() => {
    localStorage.setItem(historyKey(role), JSON.stringify(messages.slice(-40)));
  }, [messages, role]);

  useEffect(() => {
    const messageList = messagesRef.current;
    if (messageList) messageList.scrollTop = messageList.scrollHeight;
  }, [messages, loading]);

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

  useEffect(() => { void loadInsights(); }, [loadInsights]);

  const ask = async (promptText, selectedAttachment = attachment) => {
    const trimmedPrompt = promptText.trim();
    const attachmentContext = selectedAttachment
      ? ` Attached file: ${selectedAttachment.name} (${selectedAttachment.type || 'unknown type'}, ${Math.round(selectedAttachment.size / 1024)} KB).${selectedAttachment.text ? ` File text: ${selectedAttachment.text.slice(0, 6000)}` : ''}`
      : '';
    if (!trimmedPrompt && !selectedAttachment) return;

    const displayText = trimmedPrompt || `Please review this ${selectedAttachment.type?.startsWith('image/') ? 'image' : selectedAttachment.type?.startsWith('audio/') ? 'audio file' : 'file'}: ${selectedAttachment.name}`;
    setMessages((current) => [...current, { role: 'user', text: displayText, attachment: selectedAttachment, createdAt: new Date().toISOString() }]);
    setQuestion('');
    setAttachment(null);
    setLoading(true);

    try {
      if (selectedAttachment?.file && (selectedAttachment.type?.startsWith('image/') || selectedAttachment.type?.startsWith('audio/'))) {
        const formData = new FormData();
        formData.append('file', selectedAttachment.file);
        formData.append('question', trimmedPrompt || 'Describe this file and explain the relevant next action for my role.');
        const response = await api.post('/ai/operations/multimodal', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        const answer = response.data.answer || 'No multimodal response was returned.';
        setMessages((current) => [...current, { role: 'assistant', text: answer, createdAt: new Date().toISOString() }]);
        speak(answer);
        return;
      }
      const conversation = messages.slice(-6).map((message) => `${message.role}: ${message.text}`).join('\n');
      const response = await api.post('/ai/operations', { question: `${trimmedPrompt || 'Review the attached file and explain what I should do next.'}${attachmentContext}`, context: { role, conversation, ...(data || {}) } });
      const answer = response.data.answer || 'I could not find a verified answer for that request right now.';
      setMessages((current) => [...current, { role: 'assistant', text: answer, createdAt: new Date().toISOString() }]);
      speak(answer);
    } catch (requestError) {
      const message = requestError.userMessage || requestError.response?.data?.message || 'The Smart Operations assistant is unavailable.';
      setMessages((current) => [...current, { role: 'assistant', text: message }]);
    } finally {
      setLoading(false);
    }
  };

  const handleAttachment = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const nextAttachment = { file, name: file.name, type: file.type, size: file.size };
    if (file.type === 'text/plain' || file.type === 'text/csv') nextAttachment.text = await file.text();
    setAttachment(nextAttachment);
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
    localStorage.removeItem(historyKey(role));
    setMessages(fresh);
    setQuestion('');
    setAttachment(null);
  };

  const formatMessageTime = (message) => message.createdAt ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(message.createdAt)) : '';

  const attention = data?.attention;
  const requesterCounts = data?.requestCounts || {};
  const isRequester = role.toLowerCase() === 'requester';
  const visibleSignalCards = isRequester ? requesterSignalCards : signalCards;
  const signalValues = isRequester ? requesterCounts : attention;

  const quickStats = isRequester ? [
      { label: 'Total requests', value: requesterCounts.total || 0, tone: 'text-slate-800' },
      { label: 'Rejected', value: requesterCounts.rejected || 0, tone: 'text-red-700' },
      { label: 'Cancelled', value: requesterCounts.cancelled || 0, tone: 'text-slate-600' },
      { label: 'Overdue assets', value: attention?.overdueAssets || 0, tone: 'text-amber-700' },
    ] : [
      { label: 'Signals', value: attention?.total || 0, tone: 'text-slate-800' },
      { label: 'Low stock', value: attention?.lowStock || 0, tone: 'text-amber-700' },
      { label: 'Approvals', value: attention?.pendingApprovals || 0, tone: 'text-blue-700' },
      { label: 'Assets', value: attention?.overdueAssets || 0, tone: 'text-red-700' },
    ];

  return (
    <div className={`smart-operations-launcher ${open ? 'is-open' : ''}`}>
      {open ? (
        <section className="smart-operations-panel" aria-labelledby="smart-operations-title">
          <header className="smart-operations-header">
            <div className="flex min-w-0 items-center gap-2">
              <span className="smart-operations-avatar"><BrainCircuit className="h-4 w-4" /></span>
              <div className="min-w-0">
                <b id="smart-operations-title" className="block truncate text-[12px]">BDU Smart Assistant</b>
                <span className="flex items-center gap-1 text-[9px] text-slate-500"><i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Live, verified workspace help · {role}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={clearHistory} className="smart-operations-header-action" aria-label="Clear chat history" title="Clear chat history"><Trash2 className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => setOpen(false)} className="smart-operations-header-action" aria-label="Close Smart Operations" title="Close chat"><X className="h-4 w-4" /></button>
            </div>
          </header>

          <div className="smart-operations-welcome">
            <span className="smart-operations-welcome-icon"><Sparkles className="h-4 w-4" /></span>
            <div><b className="block text-[10px] text-slate-800">What can I help you with?</b><p className="mt-1 text-[9px] leading-4 text-slate-500">{isRequester ? 'Check your request status, understand the next approval step, and resolve returned requests.' : 'Ask about live requests, approvals, stock, assets, documents, or your next permitted action.'}</p></div>
          </div>

          {error ? (
            <div className="mt-3 flex gap-2 rounded-lg bg-red-50 p-2 text-[9px] leading-4 text-red-700">
              <CircleAlert className="h-3 w-3 shrink-0" />
              {error}
            </div>
          ) : (
            data && (
              <div className="mt-3">
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wide text-amber-800">
                    <AlertTriangle className="h-3 w-3" />
                    {isRequester ? 'Your request snapshot' : 'Attention queue'}
                  </div>
                  <b className="mt-1 block text-xl text-amber-950">{isRequester ? requesterCounts.active || 0 : attention.total || 0}</b>
                  <p className="text-[9px] text-amber-800">{firstMessage(data)}</p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  {visibleSignalCards.map(([key, label, tone, background]) => (
                    <div key={key} className={`rounded p-2 ${background}`}>
                      <b className={`block text-sm ${tone}`}>{signalValues?.[key] || 0}</b>
                      <span className={`text-[8px] ${tone}`}>{label}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">{quickStats.map((item) => (
                  <div key={item.label} className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-left">
                    <p className="text-[8px] uppercase tracking-wide text-slate-500">{item.label}</p>
                    <p className={`mt-1 text-sm font-extrabold ${item.tone}`}>{item.value}</p>
                  </div>
                ))}</div>

                {!isRequester && data.reorderRecommendations?.[0] && (
                  <div className="mt-3 flex gap-2 rounded-lg bg-emerald-50 p-2 text-[9px] leading-4 text-emerald-900">
                    <PackageCheck className="h-3 w-3 shrink-0" />
                    <span>
                      <b>{data.reorderRecommendations[0].item}</b> is below the reorder level. Recommended order: {data.reorderRecommendations[0].recommendedOrder}.
                    </span>
                  </div>
                )}
              </div>
            )
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void loadInsights()}
              disabled={refreshing}
              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1.5 text-[9px] font-bold text-slate-600 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh signals
            </button>
          </div>

          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-600">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              Suggested prompts
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  className="rounded-full border border-emerald-200 bg-white px-2 py-1 text-[9px] font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div ref={messagesRef} className="smart-operations-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`smart-operations-message ${message.role === 'assistant' ? 'smart-operations-message-assistant' : 'smart-operations-message-user'}`}
              >
                {message.text}
                {message.attachment && <span className="mt-1 flex items-center gap-1 text-[9px] opacity-75"><Paperclip className="h-3 w-3" />{message.attachment.name}</span>}
                {formatMessageTime(message) && <span className="smart-operations-message-time">{formatMessageTime(message)}</span>}
              </div>
            ))}
            {loading && (
              <div className="rounded-lg bg-white p-2 text-[10px] text-slate-500 ring-1 ring-slate-200">
                Thinking through the verified workspace data...
              </div>
            )}
          </div>

          {attachment && <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[9px] text-emerald-800"><span className="flex min-w-0 items-center gap-1.5 truncate">{attachment.type?.startsWith('audio/') ? <AudioLines className="h-3.5 w-3.5 shrink-0" /> : <FileImage className="h-3.5 w-3.5 shrink-0" />}{attachment.name}</span><button type="button" onClick={() => setAttachment(null)} className="shrink-0 rounded p-1 hover:bg-emerald-100" aria-label="Remove attachment"><X className="h-3 w-3" /></button></div>}

          <form onSubmit={handleSubmit} className="smart-operations-composer">
            <input ref={fileInputRef} type="file" accept="image/*,audio/*,.txt,.csv,.pdf,.docx,.xlsx" onChange={handleAttachment} className="hidden" />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" aria-label="Attach a file" title="Attach a file"><Paperclip className="h-4 w-4" /></button>
            <textarea
              ref={composerRef}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onInput={resizeComposer}
              onKeyDown={handleQuestionKeyDown}
              rows="1"
              placeholder="Message BDU Smart Assistant..."
              aria-label="Ask Smart Operations"
              className="smart-operations-input min-w-0 flex-1 border-0 px-1 py-2 text-[10px] outline-none"
              disabled={loading}
            />
            <button type="button" onClick={toggleListening} className={`rounded-lg p-2 ${listening ? 'bg-rose-50 text-rose-600' : 'text-slate-500 hover:bg-slate-100 hover:text-emerald-700'}`} aria-label={listening ? 'Stop voice input' : 'Start voice input'} title={listening ? 'Stop voice input' : 'Voice input'}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</button>
            <button
              type="submit"
              disabled={(!question.trim() && !attachment) || loading}
              className="rounded bg-emerald-700 px-2 text-white disabled:opacity-50"
              aria-label="Send question"
            >
              <Send className="h-3 w-3" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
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
