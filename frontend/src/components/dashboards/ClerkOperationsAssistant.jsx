import { useEffect, useRef, useState } from 'react';
import { BrainCircuit, Check, ChevronDown, ChevronUp, Clipboard, ImagePlus, Mic, Paperclip, RefreshCw, Send, Server, Square, Trash2, Volume2, X } from 'lucide-react';
import api from '../../services/api';
import { useSmartVoice } from '../../hooks/useSmartVoice';

const suggestions = [
  'What should I review next?',
  'Are any issue documents missing?',
  'Explain the Clerk handoff workflow',
];

export default function ClerkOperationsAssistant({ panelOnly = false }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('idle');
  const [connection, setConnection] = useState('checking');
  const [open, setOpen] = useState(panelOnly);
  const [copiedId, setCopiedId] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [recording, setRecording] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const { speak } = useSmartVoice();

  const checkHealth = async () => {
    setConnection('checking');
    try {
      const response = await api.get('/health');
      setConnection(response.data.database === 'connected' ? 'connected' : 'degraded');
    } catch {
      setConnection('offline');
    }
  };

  const ask = async (event) => {
    event.preventDefault();
    const prompt = question.trim();
    if ((!prompt && !attachment) || status === 'asking') return;
    setStatus('asking');
    setQuestion('');
    const messageId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMessages((current) => [...current, { id: messageId, role: 'user', text: prompt || 'Analyze the attached file.' }]);
    try {
      let response;
      if (attachment) {
        const formData = new FormData();
        formData.append('file', attachment);
        formData.append('question', prompt || 'Describe this attachment and explain the relevant next action for my Clerk role.');
        response = await api.post('/ai/operations/multimodal', formData);
      } else {
        response = await api.post('/ai/clerk', {
        question: prompt,
        context: {
          role: 'Clerk',
          workflow: ['Record Requests', 'Issue Documents', 'Transactions', 'Documents & Files', 'Reports', 'Request History'],
          instruction: 'Use only verified Clerk-scoped facts. Give a concise next action. Never approve, edit, assign, issue, or claim that a record changed.',
        },
        });
      }
      const answer = response.data.answer || 'No guidance was returned.';
      setAttachment(null);
      setMessages((current) => [...current, { id: `${messageId}-answer`, role: 'assistant', text: answer }]);
      speak(answer);
      setStatus('answered');
    } catch (error) {
      setMessages((current) => [...current, { id: `${messageId}-error`, role: 'assistant', text: error.response?.data?.message || 'The Clerk copilot is unavailable.', error: true }]);
      setStatus('error');
    }
  };

  const chooseFile = (event) => {
    const file = event.target.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type.startsWith('audio/'))) setAttachment(file);
    event.target.value = '';
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setMessages((current) => [...current, { id: `${Date.now()}-recording`, role: 'assistant', text: 'Microphone recording is not supported by this browser.', error: true }]);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setAttachment(new File(audioChunksRef.current, `clerk-voice-${Date.now()}.webm`, { type: recorder.mimeType || 'audio/webm' }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setMessages((current) => [...current, { id: `${Date.now()}-recording-error`, role: 'assistant', text: 'Microphone permission was not granted.', error: true }]);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void checkHealth(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const copyMessage = async (message) => {
    await navigator.clipboard?.writeText(message.text);
    setCopiedId(message.id);
    window.setTimeout(() => setCopiedId(''), 1500);
  };

  const healthLabel = connection === 'connected' ? 'Database connected' : connection === 'degraded' ? 'Database degraded' : connection === 'offline' ? 'API unavailable' : 'Checking connection';
  const statusTone = status === 'error' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-blue-100 bg-blue-50 text-blue-950';

  return <section className="clerk-operations-assistant min-w-0 overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xl">{!panelOnly && <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-3"><div className="flex min-w-0 items-center gap-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><BrainCircuit className="h-4 w-4" /></span><div className="min-w-0"><b className="block truncate text-xs text-slate-900">Clerk Operations Assistant</b><span className="block truncate text-[10px] text-slate-500">Text, image, and voice understanding from verified workspace data</span></div></div><div className="flex shrink-0 items-center gap-2"><span className={`hidden rounded-full px-2 py-1 text-[9px] font-bold sm:inline ${connection === 'connected' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{healthLabel}</span><button type="button" onClick={checkHealth} aria-label="Refresh connection" title="Refresh connection" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><RefreshCw className={`h-4 w-4 ${connection === 'checking' ? 'animate-spin' : ''}`} /></button><button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? 'Collapse assistant' : 'Expand assistant'} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button></div></div>}{open && <div className={`${panelOnly ? 'p-3' : 'border-t border-slate-100 p-3'}`}><div className="flex items-center justify-between gap-2"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700">Suggested prompts</p>{messages.length > 0 && <button type="button" onClick={() => { setMessages([]); setStatus('idle'); }} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[9px] font-bold text-slate-500 hover:bg-slate-100"><Trash2 className="h-3 w-3" />Clear chat</button>}</div><div className="mt-2 flex flex-wrap gap-1.5">{suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setQuestion(suggestion)} className="max-w-full truncate rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-[9px] font-semibold text-blue-700 hover:bg-blue-100">{suggestion}</button>)}</div>{attachment && <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] text-blue-800"><span className="flex min-w-0 items-center gap-2"><ImagePlus className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{attachment.name}</span></span><button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment" className="rounded p-1 hover:bg-white"><X className="h-3.5 w-3.5" /></button></div>}<div className="mt-3 max-h-[360px] min-h-[150px] space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3" aria-live="polite">{messages.length === 0 && <div className="flex h-[130px] items-center justify-center text-center text-[10px] leading-5 text-slate-500">Ask a question, attach an image, or record a voice note for verified Clerk guidance.</div>}{messages.map((message) => <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[88%] rounded-2xl px-3 py-2.5 text-[10px] leading-5 shadow-sm ${message.role === 'user' ? 'rounded-br-md bg-blue-700 text-white' : message.error ? 'rounded-bl-md border border-amber-200 bg-amber-50 text-amber-950' : 'rounded-bl-md border border-slate-200 bg-white text-slate-700'}`}><p className="whitespace-pre-wrap break-words">{message.text}</p>{message.role === 'assistant' && <div className="mt-2 flex gap-1 border-t border-slate-100 pt-1"><button type="button" onClick={() => speak(message.text)} aria-label="Read response aloud" title="Read response aloud" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"><Volume2 className="h-3.5 w-3.5" /></button><button type="button" onClick={() => copyMessage(message)} aria-label="Copy response" title="Copy response" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700">{copiedId === message.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Clipboard className="h-3.5 w-3.5" />}</button></div>}</div></div>)}{status === 'asking' && <div className="flex justify-start"><div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3 py-2 text-[10px] text-slate-500">Assistant is checking the attachment and verified workspace data...</div></div>}<div ref={messagesEndRef} /></div><form onSubmit={ask} className="mt-3 flex min-w-0 items-end gap-2"><input ref={fileInputRef} type="file" accept="image/*,audio/*" onChange={chooseFile} className="hidden" /><button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Attach image or audio" title="Attach image or audio" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"><Paperclip className="h-4 w-4" /></button><button type="button" onClick={toggleRecording} aria-label={recording ? 'Stop recording' : 'Record voice note'} title={recording ? 'Stop recording' : 'Record voice note'} className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${recording ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>{recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</button><textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder={attachment ? 'Add a question about this attachment...' : 'Message Clerk Assistant...'} rows="2" className="min-w-0 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-[10px] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" disabled={status === 'asking'} /><button type="submit" disabled={(!question.trim() && !attachment) || status === 'asking'} aria-label="Send message" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"><Send className="h-4 w-4" /></button></form><p className="mt-2 text-[9px] text-slate-400">Local image/audio files are sent only to the protected multimodal endpoint. The assistant never approves, edits, assigns, or issues records.</p></div>}</section>;
}
