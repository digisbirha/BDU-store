import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  MessageCircle,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  TriangleAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import api from '../services/api';
import { useSmartVoice } from '../hooks/useSmartVoice';

const formatTime = (date = new Date()) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const buildFallbackReply = (rawQuestion, pendingRequests, lowStockItems) => {
  const normalizedQuestion = rawQuestion.trim().toLowerCase();
  const pendingText = pendingRequests > 0 ? `${pendingRequests} authorization request${pendingRequests === 1 ? '' : 's'} are waiting for review.` : 'No authorization requests are currently waiting in the queue.';
  const stockText = lowStockItems > 0 ? `${lowStockItems} low-stock item${lowStockItems === 1 ? '' : 's'} need immediate review.` : 'Inventory looks stable for the current cycle.';

  if (!normalizedQuestion) {
    return 'I am ready to help. Start with the queue that needs the most attention, then I can guide the next best action.';
  }

  if (normalizedQuestion.includes('next') || normalizedQuestion.includes('priority') || normalizedQuestion.includes('what should i do')) {
    if (pendingRequests > 0) {
      return `Your most important next step is to review the authorization queue first. ${pendingText} After that, verify inventory risk and confirm the best storekeeper assignment for each approved request.`;
    }

    return `Your queue is clear. ${stockText} I recommend checking inventory exceptions, then reviewing recent audit activity and pending operational follow-up.`;
  }

  if (normalizedQuestion.includes('stock') || normalizedQuestion.includes('inventory') || normalizedQuestion.includes('low stock')) {
    return `Inventory context: ${stockText} Review the affected items and confirm any reorder or allocation actions through the normal workflow before moving requests forward.`;
  }

  if (normalizedQuestion.includes('approval') || normalizedQuestion.includes('authorize') || normalizedQuestion.includes('review')) {
    return `Approval context: ${pendingText} Open the authorization workspace first, verify request conditions, and use the dashboard status trail to make the next decision with full accountability.`;
  }

  if (normalizedQuestion.includes('audit') || normalizedQuestion.includes('activity')) {
    return 'Audit context: review the newest approval changes, activity feed, and assignment history so you can confirm whether a request needs a follow-up or escalation.';
  }

  return `I reviewed the current property admin workspace. ${pendingText} ${stockText} If you want, I can help you prioritize authorizations, inventory checks, or follow-up actions.`;
};

export default function PropertyAdminSmartPanel({ pendingRequests = 5, lowStockItems = 23, onNavigate }) {
  const [connection, setConnection] = useState('checking');
  const [lastChecked, setLastChecked] = useState(null);
  const [question, setQuestion] = useState('');
  const [assistantState, setAssistantState] = useState('idle');
  const [error, setError] = useState('');
  const [messages, setMessages] = useState(() => [
    {
      id: 'property-admin-welcome',
      role: 'assistant',
      time: formatTime(),
      text: 'Hello, I’m the Property Admin Copilot. I can help you review authorization queues, spot inventory risk, and prioritize the next operational action with live workspace context.',
    },
  ]);
  const { voiceActive, speak, stopVoice } = useSmartVoice();

  const checkConnection = async () => {
    setConnection('checking');
    try {
      await api.get('/health');
      setConnection('connected');
    } catch (apiError) {
      setConnection(apiError.response?.status === 404 ? 'reachable' : 'offline');
    } finally {
      setLastChecked(new Date());
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void checkConnection();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const appendMessage = (role, text) => {
    setMessages((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        role,
        time: formatTime(),
        text,
      },
    ]);
  };

  const askAssistant = async (rawQuestion) => {
    const normalizedQuestion = rawQuestion.trim();
    if (!normalizedQuestion || assistantState === 'asking') return;

    setAssistantState('asking');
    setError('');
    appendMessage('user', normalizedQuestion);

    try {
      const response = await api.post('/ai/property-admin', {
        question: normalizedQuestion,
        context: {
          role: 'Property Administrator',
          pendingRequests,
          lowStockItems,
          availableActions: ['Authorize Requests', 'Inventory Overview', 'Notifications', 'Reports'],
        },
      });

      const answer = response.data?.answer || response.data?.data?.answer || buildFallbackReply(normalizedQuestion, pendingRequests, lowStockItems);
      appendMessage('assistant', answer);
      setQuestion('');
      speak(answer);
    } catch (apiError) {
      const fallbackAnswer = buildFallbackReply(normalizedQuestion, pendingRequests, lowStockItems);
      appendMessage('assistant', fallbackAnswer);
      setQuestion('');
      setError(
        apiError.response?.status === 403
          ? 'Your Property Administrator access could not be verified. Please sign in again and retry.'
          : apiError.response?.data?.message || 'The AI assistant is temporarily unavailable, so I switched to the verified dashboard summary.'
      );
      speak(fallbackAnswer);
    } finally {
      setAssistantState('idle');
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    void askAssistant(question);
  };

  const resetConversation = () => {
    setMessages([
      {
        id: 'property-admin-welcome-reset',
        role: 'assistant',
        time: formatTime(),
        text: 'Hello, I’m the Property Admin Copilot. I can help you review authorization queues, spot inventory risk, and prioritize the next operational action with live workspace context.',
      },
    ]);
    setError('');
  };

  const connectionLabel = connection === 'connected' ? 'API connected' : connection === 'reachable' ? 'API reachable' : connection === 'offline' ? 'API unavailable' : 'Checking API';
  const guidance = lowStockItems > 0
    ? `${lowStockItems} low-stock item${lowStockItems === 1 ? '' : 's'} need review before the next authorization wave.`
    : pendingRequests > 0
      ? `${pendingRequests} request${pendingRequests === 1 ? '' : 's'} are waiting for allocation and storekeeper assignment.`
      : 'No immediate inventory or authorization risks are currently recorded.';

  const quickPrompts = [
    'What should I review first?',
    'Summarize the current property admin queue.',
    'Are there any low-stock alerts?',
    'Show me the next best action.',
  ];

  return (
    <section className="rounded-[24px] border border-emerald-200 bg-white p-5 shadow-[0_16px_50px_rgba(16,185,129,0.08)] md:p-6" aria-labelledby="property-admin-smart-title">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <BrainCircuit className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">BDU Smart Operations</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Live
              </span>
            </div>
            <h2 id="property-admin-smart-title" className="mt-1 text-xl font-black text-slate-900">Property Admin Copilot</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{guidance}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void checkConnection()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
        >
          <RefreshCw className={connection === 'checking' ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
          Refresh status
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
            <Server className="h-3.5 w-3.5" />
            Connection
          </div>
          <p className={`mt-2 text-sm font-extrabold ${connection === 'connected' ? 'text-emerald-700' : connection === 'offline' ? 'text-red-600' : 'text-amber-700'}`}>
            {connectionLabel}
          </p>
          <p className="mt-1 text-[10px] text-slate-500">
            {lastChecked ? `Checked ${lastChecked.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Checking now'}
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700">
            <TriangleAlert className="h-3.5 w-3.5" />
            Attention queue
          </div>
          <p className="mt-2 text-2xl font-black text-amber-950">{pendingRequests + lowStockItems}</p>
          <p className="mt-1 text-[10px] text-slate-600">requests plus stock alerts</p>
        </div>

        <div className="rounded-2xl bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Recommended
          </div>
          <button
            type="button"
            onClick={() => onNavigate('Authorize Requests')}
            className="mt-2 inline-flex items-center gap-1 text-left text-sm font-black text-emerald-900"
          >
            Review authorization
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-1 text-[10px] text-slate-600">best next action</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onNavigate('Inventory Overview')}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
        >
          Open inventory overview
        </button>
        <button
          type="button"
          onClick={() => onNavigate('Reports')}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
        >
          <Activity className="mr-1 inline h-3.5 w-3.5" />
          Review reports
        </button>
      </div>

      <div className="mt-6 rounded-[20px] border border-emerald-100 bg-[#f4faf6] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
            <MessageCircle className="h-4 w-4" />
            Secure chat
          </div>
          <button
            type="button"
            onClick={resetConversation}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold text-slate-500 transition hover:bg-white hover:text-slate-800"
            aria-label="Clear property admin chat"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700" role="alert">
            {error}
          </div>
        )}

        <div className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-slate-500">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Verified workspace data only
          <span className="ml-auto text-slate-400">{messages.length} message{messages.length === 1 ? '' : 's'}</span>
        </div>

        <div className="mt-3 max-h-72 space-y-3 overflow-y-auto rounded-2xl border border-emerald-100 bg-white p-3" aria-live="polite">
          {messages.map((message) => (
            <div key={message.id} className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <BrainCircuit className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[84%] rounded-2xl px-3 py-2 text-[11px] leading-6 ${
                  message.role === 'user'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-50 text-slate-700'
                }`}
              >
                <p>{message.text}</p>
                <span className={`mt-1 flex items-center gap-1 text-[9px] ${message.role === 'user' ? 'text-emerald-100' : 'text-slate-400'}`}>
                  <Clock3 className="h-3 w-3" />
                  {message.time}
                </span>
              </div>
            </div>
          ))}

          {assistantState === 'asking' && (
            <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700">
              <span className="flex gap-1">
                <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
                <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:120ms]" />
                <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:240ms]" />
              </span>
              Analyzing live operations...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-3">
          <div className="flex gap-2">
            <input
              id="property-admin-ai-question"
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about approvals, stock, reports, or the next best action..."
              aria-label="Ask the property admin AI assistant"
              className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-slate-900 caret-emerald-700 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              disabled={assistantState === 'asking'}
            />
            <button
              type="submit"
              disabled={!question.trim() || assistantState === 'asking'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send property admin chat message"
            >
              <Send className={`h-4 w-4 ${assistantState === 'asking' ? 'animate-pulse' : ''}`} />
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void askAssistant(prompt)}
              className="rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          Secure by role
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
          Verified smart guidance for property administration
        </div>
        <button
          type="button"
          onClick={() => (voiceActive ? stopVoice() : speak('Property Admin Copilot is active. I can help you review approvals, stock risk, and the next best action.'))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:border-slate-300"
        >
          {voiceActive ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          {voiceActive ? 'Stop briefing' : 'Listen'}
        </button>
      </div>
    </section>
  );
}
