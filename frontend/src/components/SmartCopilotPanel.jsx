import { useState } from 'react';
import { Activity, ArrowRight, BrainCircuit, CheckCircle2, Clock3, MessageCircle, RefreshCw, Send, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import requesterCopilotCampus from '../assets/image2.png';
import { useSmartVoice } from '../hooks/useSmartVoice';
import api from '../services/api';

const ROLE_GUIDANCE = {
  Requester: {
    title: 'Request clarity assistant',
    description: 'Your next request can move faster when the purpose, quantity, and destination are complete.',
    action: 'Create a request',
  },
  Storekeeper: {
    title: 'Inventory action assistant',
    description: 'Smart prioritization keeps ready-to-issue requests moving while low-stock items stay visible.',
    action: 'Review stock alerts',
  },
  Clerk: {
    title: 'Transaction accuracy assistant',
    description: 'Check assigned items and references before marking the next issue ready for dispatch.',
    action: 'Review picking tasks',
  },
  Head: {
    title: 'Approval decision assistant',
    description: 'Review pending requests with department context and a clear audit trail before approving.',
    action: 'Open approvals',
  },
  'Property Administrator': {
    title: 'Allocation assistant',
    description: 'Balance approved requests against availability and assign the next best operational owner.',
    action: 'Review assignments',
  },
  Admin: {
    title: 'System health assistant',
    description: 'Monitor roles, activity, and live events from one accountable command surface.',
    action: 'Review system activity',
  },
};

export default function SmartCopilotPanel(props) {
  const role = props.currentUser?.role || 'Requester';
  return <SmartCopilotPanelContent key={role} {...props} />;
}

function SmartCopilotPanelContent({
  currentUser,
  variant = 'default',
  telemetryMetrics = {},
  realtimeEventCount = 0,
  onAction,
  onRefresh,
  recommendedAction,
}) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState('');
  const { voiceActive, speak, stopVoice } = useSmartVoice();
  const role = currentUser?.role || 'Requester';
  const guidance = ROLE_GUIDANCE[role] || ROLE_GUIDANCE.Requester;
  const lowStockCount = Number(telemetryMetrics.lowStockCount) || 0;
  const pendingCount = Number(
    telemetryMetrics.pending ?? telemetryMetrics.pendingApproval ?? telemetryMetrics.readyToIssue,
  ) || 0;
  const correctionCount = Number(telemetryMetrics.corrections) || 0;
  const rejectedCount = Number(telemetryMetrics.rejected) || 0;
  const workflowPendingCount = Math.max(0, pendingCount - correctionCount);
  const attentionCount = Number(
    telemetryMetrics.attentionCount
      ?? (pendingCount + rejectedCount + lowStockCount),
  ) || 0;
  const activityCount = Number(realtimeEventCount) || 0;
  const requesterDashboardVariant = variant === 'requester-dashboard';
  const nextAction = recommendedAction || guidance.action;
  const quickQuestions = role === 'Admin'
    ? [
      'What needs administrator attention right now?',
      'Summarize users, inventory, and requests.',
      'Which audit or system activity should I review?',
      'What is the next best admin action?',
    ]
    : [
      'What should I do next?',
      'Summarize the live operations context.',
      'Which requests need attention?',
      'Show me the important reports.',
    ];

  const formatTime = (date = new Date()) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const makeWelcomeMessage = () => ({
    role: 'assistant',
    id: `welcome-${Date.now()}-${role}`,
    time: formatTime(),
    text: `Hello, I’m Smart Copilot for the ${role} workspace. I can summarize live operations, highlight requests that need attention, and recommend the next best action.`,
  });

  const [messages, setMessages] = useState(() => [makeWelcomeMessage()]);

  const addMessage = (message) =>
    setMessages((current) => [...current, { ...message, id: `${Date.now()}-${current.length}`, time: formatTime() }]);

  const buildSmartReply = (rawQuestion) => {
    const normalizedQuestion = rawQuestion.trim().toLowerCase();
    const requesterRequestSummary = [
      workflowPendingCount > 0 && `${workflowPendingCount} request${workflowPendingCount === 1 ? '' : 's'} are moving through review.`,
      correctionCount > 0 && `${correctionCount} returned request${correctionCount === 1 ? '' : 's'} need${correctionCount === 1 ? 's' : ''} a correction.`,
      rejectedCount > 0 && `${rejectedCount} rejected request${rejectedCount === 1 ? '' : 's'} need follow-up.`,
    ].filter(Boolean).join(' ');
    const requestSummary = role === 'Requester'
      ? requesterRequestSummary || 'No requests currently need your attention.'
      : pendingCount > 0
        ? `${pendingCount} request${pendingCount === 1 ? '' : 's'} need${pendingCount === 1 ? 's' : ''} attention in the active queue.`
        : 'There are no pending requests waiting for review right now.';

    const stockSummary = lowStockCount > 0
      ? `${lowStockCount} low-stock signal${lowStockCount === 1 ? '' : 's'} need attention.`
      : 'Inventory levels look healthy right now.';

    const liveSummary = `${requestSummary} ${stockSummary} ${activityCount} recent activity record${activityCount === 1 ? '' : 's'} are available in this workspace.`;

    const workflowMap = {
      Requester: 'Create a complete request, then track it through approval, verification, and issue processing.',
      Storekeeper: 'Review stock availability and assigned work, confirm the request is ready for issue, then complete the issue/documentation flow.',
      Clerk: 'Check active requests, verify details, confirm missing issue-slip documentation, and move each request to the correct next workflow stage.',
      Head: 'Review your department approval queue, approve or reject requests with the correct context, and monitor stock, assets, and department trends.',
      'Property Administrator': 'Review property authorization requests, confirm asset and assignment conditions, then approve or reassign with the right operational controls.',
      Admin: 'Monitor system health across approvals, inventory, assets, and documentation, then address the highest-priority signals first.',
    };

    if (!normalizedQuestion) {
      return `I’m ready to help. ${liveSummary}`;
    }

    if (
      normalizedQuestion.includes('workflow') ||
      normalizedQuestion.includes('how does') ||
      normalizedQuestion.includes('logic') ||
      normalizedQuestion.includes('process') ||
      normalizedQuestion.includes('system') ||
      normalizedQuestion.includes('what is the flow')
    ) {
      return `The BDU Smart Store workflow for ${role} is: ${workflowMap[role] || workflowMap.Requester} Right now, ${liveSummary}`;
    }

    if (
      normalizedQuestion.includes('what should i do next') ||
      normalizedQuestion.includes('next step') ||
      normalizedQuestion.includes('what now') ||
      normalizedQuestion.includes('priority') ||
      normalizedQuestion.includes('most important')
    ) {
      if (role === 'Head') {
        return pendingCount > 0
          ? `Your best next step is to open the pending approvals queue first. ${requestSummary} Review the most urgent requests, then approve or reject them through the normal head approval flow.`
          : `Your approval queue is clear. The best next step is to review live stock signals, outstanding department assets, and the latest reports so you can act early when new approvals arrive.`;
      }

      if (role === 'Requester') {
        return `${nextAction} is your recommended next step. ${requestSummary} Keep each request's material, quantity, destination, and required date accurate so it can move through the workflow.`;
      }

      if (role === 'Storekeeper') {
        return lowStockCount > 0
          ? `Your best next step is to verify the low-stock items first. ${stockSummary} Then review the assigned requests and complete issue processing with the required documentation.`
          : `Your next step is to check the next assigned requests and confirm issue readiness so the store workflow continues smoothly.`;
      }

      if (role === 'Clerk') {
        return `Your best next step is to verify the active request list and confirm all issue slips are documented. ${liveSummary}`;
      }

      if (role === 'Property Administrator') {
        return pendingCount > 0
          ? `Your best next step is to review the property authorization queue first. ${requestSummary} Confirm availability, assignment conditions, and then complete the authorization through the normal workflow.`
          : `Your queue is clear. The best next step is to review asset follow-up and unresolved cases so the property flow remains stable.`;
      }

      return `Your best next step is to start with the highest-priority signal in the dashboard. ${liveSummary}`;
    }

    if (normalizedQuestion.includes('summary') || normalizedQuestion.includes('overview') || normalizedQuestion.includes('operations')) {
      return `Here is the live operations summary for ${role}: ${liveSummary} The current workspace is focused on ${guidance.action.toLowerCase()}, with the strongest immediate priority being the live queue and workflow signals.`;
    }

    if (normalizedQuestion.includes('request') || normalizedQuestion.includes('approval') || normalizedQuestion.includes('review')) {
      return pendingCount > 0
        ? `The approval workflow is active. ${requestSummary} Open the pending requests view first, verify the most urgent items, and finish the review cycle before moving to reporting.`
        : 'The approval queue is clear. No requests are currently waiting for your review, so you can focus on summaries, reports, or follow-up activity.';
    }

    if (normalizedQuestion.includes('stock') || normalizedQuestion.includes('inventory') || normalizedQuestion.includes('low stock')) {
      return lowStockCount > 0
        ? `Inventory attention is needed. ${stockSummary} I recommend reviewing the affected items early so you can prevent delayed issue requests or missed replenishment actions.`
        : 'Inventory is currently stable. No low-stock alerts are active, so the next focus should be approvals and operational reporting.';
    }

    if (normalizedQuestion.includes('report') || normalizedQuestion.includes('reports')) {
      return `For ${role}, the most useful reports are the recent request activity, current approval status, and latest department trend view. ${liveSummary} I can help you focus on the exact report that matches the next decision you need to make.`;
    }

    if (normalizedQuestion.includes('audit') || normalizedQuestion.includes('activity') || normalizedQuestion.includes('users')) {
      return `There ${activityCount === 1 ? 'is' : 'are'} ${activityCount} recent activity record${activityCount === 1 ? '' : 's'} in this workspace. Review the latest activity first, then verify whether any approvals or inventory changes need follow-up.`;
    }

    return `I reviewed the current workspace context for ${role}. ${liveSummary} If you want, I can help you summarize approvals, highlight stock signals, explain the workflow logic, or suggest the next best operational action.`;
  };

  const answerQuestion = async (rawQuestion) => {
    const normalizedQuestion = rawQuestion.trim();
    if (!normalizedQuestion || isAsking) return;

    setIsAsking(true);
    setError('');
    addMessage({ role: 'user', text: normalizedQuestion });

    try {
      const response = await api.post('/ai/operations', { question: normalizedQuestion });
      const answer = response.data?.answer || response.data?.data?.answer;
      const nextAnswer = answer || buildSmartReply(normalizedQuestion);
      if (!answer) setError('Smart Copilot returned no response. Showing local dashboard guidance instead.');
      addMessage({ role: 'assistant', text: nextAnswer });
      setQuestion('');
      speak(nextAnswer);
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Smart Copilot is unavailable. Showing local dashboard guidance instead.');
      const fallbackAnswer = buildSmartReply(normalizedQuestion);
      addMessage({ role: 'assistant', text: fallbackAnswer });
      setQuestion('');
      speak(fallbackAnswer);
    } finally {
      setIsAsking(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setError('');
    try {
      if (onRefresh) {
        const refreshed = await onRefresh();
        if (refreshed === false) throw new Error('Dashboard data could not be refreshed.');
        addMessage({ role: 'assistant', text: 'Requests and notifications refreshed. Assigned assets are updating, and recommendations reflect the latest activity.' });
      } else {
        const response = await api.post('/ai/operations', {
          question: 'Summarize the latest live operational context and the most important next action.',
        });
        const answer = response.data?.answer || response.data?.data?.answer;
        if (!answer) throw new Error('Smart Copilot returned no refreshed insight.');
        addMessage({ role: 'assistant', text: answer });
      }
    } catch (refreshError) {
      setError(refreshError.response?.data?.message || refreshError.message || 'Could not refresh dashboard insights.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const toggleVoiceBriefing = () => {
    if (voiceActive) {
      stopVoice();
      return;
    }

    speak(`BDU Smart Copilot briefing for ${role}. ${guidance.description} Recommended next action: ${nextAction}.`);
  };

  const handleAsk = (event) => {
    event.preventDefault();
    void answerQuestion(question);
  };

  return (
    <section className={`relative isolate overflow-hidden rounded-3xl border p-5 shadow-[0_18px_45px_rgba(37,99,235,0.08)] md:p-7 ${requesterDashboardVariant ? 'border-blue-200 bg-white/85 backdrop-blur-sm' : 'border-blue-200 bg-white'}`} aria-labelledby="smart-copilot-title">
      {requesterDashboardVariant && <>
        <img src={requesterCopilotCampus} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_68%] opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-white/95 via-white/90 to-blue-50/55" />
      </>}
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
            <BrainCircuit size={25} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">BDU Smart Copilot</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Live context
              </span>
            </div>
            <h2 id="smart-copilot-title" className="mt-1 text-xl font-black text-slate-900">{guidance.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{guidance.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 self-start">
          <button
            type="button"
            onClick={toggleVoiceBriefing}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              voiceActive ? 'border-cyan-400 bg-cyan-50 text-cyan-700' : 'border-blue-200 text-blue-700 hover:border-blue-400 hover:bg-blue-50'
            }`}
            aria-pressed={voiceActive}
            aria-label={voiceActive ? 'Stop smart voice briefing' : 'Play smart voice briefing'}
          >
            {voiceActive ? <VolumeX size={14} /> : <Volume2 size={14} />}
            {voiceActive ? 'Stop briefing' : 'Listen to briefing'}
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 transition hover:border-blue-400 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
            aria-label="Refresh smart copilot insights"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-blue-50 p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-blue-700"><Activity size={14} /> Recent activity</div>
        <p className="mt-2 text-2xl font-black text-blue-950">{activityCount}</p>
        <p className="text-xs text-slate-600">records in this workspace</p>
        </div>
        <div className="rounded-2xl bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-amber-700"><Sparkles size={14} /> Attention queue</div>
          <p className="mt-2 text-2xl font-black text-amber-950">{attentionCount}</p>
          <p className="text-xs text-slate-600">signals to review</p>
        </div>
        <div className="rounded-2xl bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-emerald-700"><CheckCircle2 size={14} /> Recommended</div>
          <p className="mt-2 text-sm font-black text-emerald-950">{nextAction}</p>
          <p className="text-xs text-slate-600">next best action</p>
        </div>
      </div>

      <button type="button" onClick={onAction} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition hover:text-blue-900">
        Open {nextAction}
        <ArrowRight size={16} />
      </button>

      <div className="mt-6 rounded-2xl border border-emerald-100 bg-[#f4faf6] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
          <MessageCircle size={15} />
            Ask Smart Copilot
          </div>
          {messages.length > 0 && <button type="button" onClick={() => setMessages([makeWelcomeMessage()])} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold text-slate-500 transition hover:bg-white hover:text-slate-800" aria-label="Clear copilot conversation"><Trash2 size={13} />Clear chat</button>}
        </div>
        {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
        <div className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500" />Using current workspace context <span className="ml-auto">{messages.length} message{messages.length === 1 ? '' : 's'}</span></div>
        {messages.length > 0 && <div className="mt-3 max-h-64 space-y-3 overflow-y-auto rounded-xl border border-emerald-100 bg-white p-3" aria-live="polite">
          {messages.map((message) => <div key={message.id} className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {message.role === 'assistant' && <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"><BrainCircuit size={14} /></div>}
            <div className={`max-w-[84%] rounded-xl px-3 py-2 text-xs leading-5 ${message.role === 'user' ? 'bg-emerald-700 text-white' : 'bg-slate-50 text-slate-700'}`}><p>{message.text}</p><span className={`mt-1 flex items-center gap-1 text-[9px] ${message.role === 'user' ? 'text-emerald-100' : 'text-slate-400'}`}><Clock3 size={10} />{message.time}</span></div>
          </div>)}
          {isAsking && <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:120ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:240ms]" /></span>Analyzing live operations...</div>}
        </div>}
        <form onSubmit={handleAsk} className="mt-3 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about stock, approvals, requests, or reports..."
            aria-label="Ask Smart Copilot a question"
            disabled={isAsking}
            className="smart-copilot-input min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-slate-900 caret-emerald-700 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          />
          <button type="submit" disabled={isAsking || !question.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50" aria-label="Ask Smart Copilot">
            <Send size={16} className={isAsking ? 'animate-pulse' : ''} />
          </button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Smart Copilot suggested questions">
          {quickQuestions.map((quickQuestion) => (
            <button
              key={quickQuestion}
              type="button"
              onClick={() => answerQuestion(quickQuestion)}
              disabled={isAsking}
              className="rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700"
            >
              {quickQuestion}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
