import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileText, RefreshCw, Save, ShieldCheck, View } from 'lucide-react';
import { getClerkQueue, getRequest } from '../../services/requestService';
import transactionService from '../../services/transactionService';
import documentService from '../../services/documentService';
import { downloadBlob } from '../../utils/download';
import DashboardPagination from './DashboardPagination';

const visibleStatuses = new Set(['ready', 'partially_issued', 'issued', 'transaction_recorded', 'completed']);
const responseData = (response) => response?.data?.data ?? response?.data ?? [];
const errorMessage = (error) => error?.response?.data?.message || error?.response?.data?.error || 'The operation could not be completed.';
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : '-';

function Stat({ title, value, subtitle, tone, Icon }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div><p className={`text-[10px] font-bold ${tone}`}>{title}</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p><p className="mt-1 text-[10px] text-slate-500">{subtitle}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 ${tone}`}><Icon className="h-5 w-5" /></span></div></div>;
}

function Field({ label, value, children }) {
  return <label className="block text-[10px] font-bold text-slate-700">{label}{children || <input value={value || ''} readOnly className="mt-1.5 h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2 text-[10px] text-slate-600" />}</label>;
}

export default function ClerkIssueDocumentsView() {
  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [selectedLineId, setSelectedLineId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [transaction, setTransaction] = useState(null);
  const [document, setDocument] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [tab, setTab] = useState('pending');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const selectedRequest = requests.find((request) => request._id === selectedId);
  const selectedLine = selectedRequest?.items?.find((line) => line._id === selectedLineId) || selectedRequest?.items?.[0];
  const issuedTotal = selectedRequest?.items?.reduce((sum, line) => sum + (line.issuedQuantity || 0), 0) || 0;
  const pendingCount = requests.filter((request) => request.status === 'issued').length;
  const completedCount = requests.filter((request) => request.status === 'completed').length;
  const allFilteredRequests = useMemo(() => requests.filter((request) => tab === 'pending' ? request.status === 'issued' : tab === 'issued' ? ['transaction_recorded', 'completed'].includes(request.status) : true), [requests, tab]);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(allFilteredRequests.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const filteredRequests = allFilteredRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const resetSelection = useCallback((request) => {
    const firstLine = request?.items?.[0];
    setTransaction(null);
    setDocument(null);
    setDocuments([]);
    setSelectedLineId(firstLine?._id || '');
    setQuantity(firstLine?.issuedQuantity?.toString() || '');
    setNotes('');
  }, []);

  const loadRequests = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const data = responseData(await getClerkQueue());
      const operationalRequests = data.filter((request) => visibleStatuses.has(request.status));
      setRequests(operationalRequests);
      const nextRequest = operationalRequests.find((request) => request._id === selectedId) || operationalRequests[0] || null;
      if (nextRequest?._id !== selectedId) resetSelection(nextRequest);
      setSelectedId(nextRequest?._id || '');
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setBusy(false); }
  }, [resetSelection, selectedId]);

  useEffect(() => { const timer = window.setTimeout(() => { void loadRequests(); }, 0); return () => window.clearTimeout(timer); }, [loadRequests]);

  const selectRequest = async (requestId) => {
    resetSelection(requests.find((request) => request._id === requestId));
    setSelectedId(requestId); setNotice(''); setError('');
    try {
      const detail = responseData(await getRequest(requestId));
      setRequests((current) => current.map((request) => request._id === requestId ? detail : request));
      resetSelection(detail);
    } catch (requestError) { setError(errorMessage(requestError)); }
  };

  const loadDocuments = async (transactionId) => {
    if (!transactionId) return;
    const data = responseData(await documentService.getDocuments(transactionId, 'StockTransaction'));
    setDocuments(data); setDocument(data.find((entry) => entry.metadata?.type === 'issue_slip') || data[0] || null);
  };

  const recordTransaction = async () => {
    if (!selectedRequest || !selectedLine) return setError('Select an issued request item first.');
    if (selectedRequest.status !== 'issued') return setError('Only physically issued requests can be recorded by a Clerk.');
    const issuedQuantity = Number(quantity);
    if (!Number.isInteger(issuedQuantity) || issuedQuantity < 1 || issuedQuantity > selectedLine.issuedQuantity) return setError('Enter a positive quantity no greater than the physically issued quantity.');
    setBusy(true); setError('');
    try {
      const result = responseData(await transactionService.record({ itemId: selectedLine.item?._id || selectedLine.item, requestItemId: selectedLine._id, transactionType: 'out', quantity: issuedQuantity, requestId: selectedRequest._id, notes }));
      setTransaction(result); setDocument(result.document || null); setNotice(`Transaction ${result.data?.transactionNumber || result.transactionNumber || 'recorded'} was recorded.`); await loadRequests();
      const transactionId = result.data?._id || result._id;
      if (transactionId) await loadDocuments(transactionId);
    } catch (transactionError) { setError(errorMessage(transactionError)); } finally { setBusy(false); }
  };

  const generateDocument = async () => {
    const transactionId = transaction?.data?._id || transaction?._id;
    if (!transactionId) return setError('Record the issued transaction before generating a document.');
    setBusy(true); setError('');
    try { const result = responseData(await documentService.generateIssueDocument(transactionId)); setDocument(result); setNotice(result.existing ? 'The existing issue document was loaded.' : 'Issue document generated successfully.'); await loadDocuments(transactionId); } catch (documentError) { setError(errorMessage(documentError)); } finally { setBusy(false); }
  };

  const fileDocument = async () => {
    const transactionId = transaction?.data?._id || transaction?._id;
    if (!transactionId) return setError('Record a transaction before filing its document.');
    setBusy(true); setError('');
    try {
      const documentNumber = document?.documentNumber || transaction?.data?.documentNumber || transaction?.documentNumber || `issue-${transactionId}`;
      const content = JSON.stringify({ request: selectedRequest, transaction: transaction?.data || transaction, notes, filedAt: new Date().toISOString() }, null, 2);
      const formData = new FormData();
      formData.append('document', new File([new Blob([content], { type: 'application/json' })], `${documentNumber}.json`, { type: 'application/json' }));
      formData.append('referenceId', transactionId); formData.append('referenceModel', 'StockTransaction');
      const result = responseData(await documentService.uploadDocument(formData));
      setDocument(result); setNotice('Issue document was saved to Documents & Files.'); await loadDocuments(transactionId);
    } catch (documentError) { setError(errorMessage(documentError)); } finally { setBusy(false); }
  };

  const downloadDocument = async () => {
    if (!document?._id) return setError('Generate or file a document before downloading it.');
    setBusy(true); setError('');
    try { const response = await documentService.downloadDocument(document._id); downloadBlob(response.data, document.originalName || document.fileName || 'issue-document'); setNotice('Document download started.'); } catch (downloadError) { setError(errorMessage(downloadError)); } finally { setBusy(false); }
  };

  const printDocument = async () => {
    if (!document?._id) return setError('Generate the requester form before printing it.');
    setBusy(true); setError('');
    try {
      const response = await documentService.downloadDocument(document._id);
      const url = URL.createObjectURL(response.data);
      const printWindow = window.open(url, '_blank', 'noopener,noreferrer');
      if (!printWindow) {
        URL.revokeObjectURL(url);
        throw new Error('Allow pop-ups to print the requester form.');
      }
      printWindow.addEventListener('load', () => printWindow.print(), { once: true });
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setNotice('Requester form opened for printing.');
    } catch (printError) { setError(errorMessage(printError)); } finally { setBusy(false); }
  };

  const refreshSelected = async () => {
    if (!selectedId) return loadRequests();
    setBusy(true); setError('');
    try { const detail = responseData(await getRequest(selectedId)); setRequests((current) => current.map((request) => request._id === selectedId ? detail : request)); setNotice('Request status and issued quantities are up to date.'); } catch (requestError) { setError(errorMessage(requestError)); } finally { setBusy(false); }
  };

  return <div className="mx-auto max-w-[1180px] space-y-4 p-4 lg:p-6">
    <button type="button" onClick={printDocument} disabled={busy || !document} className="fixed bottom-5 right-5 z-10 inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white shadow disabled:opacity-50"><View className="h-3.5 w-3.5" />Print requester form</button>
    <div><p className="text-[10px] font-bold text-blue-700">Dashboard <span className="px-1 text-slate-400">/</span> Issue Documents</p><h2 className="mt-1 text-2xl font-extrabold text-[#102b50]">Issue Documents</h2><p className="mt-1 text-[11px] text-slate-500">Review formal receipts and historical issue documents generated by Storekeeper operations.</p></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat title="Issued Requests" value={pendingCount} subtitle="Ready for Clerk recording" tone="text-blue-600" Icon={FileText} /><Stat title="Completed Requests" value={completedCount} subtitle="Transaction recorded" tone="text-emerald-600" Icon={CheckCircle2} /><Stat title="Saved Documents" value={documents.length} subtitle="Selected transaction" tone="text-amber-600" Icon={Save} /><Stat title="Physical Issue Control" value="Storekeeper" subtitle="Clerk cannot issue stock" tone="text-purple-600" Icon={ShieldCheck} /></section>
    <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1 text-[10px] font-bold shadow-sm"><button type="button" onClick={() => { setTab('pending'); setPage(1); }} className={`rounded px-4 py-2 ${tab === 'pending' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}>Pending recording ({pendingCount})</button><button type="button" onClick={() => { setTab('issued'); setPage(1); }} className={`rounded px-4 py-2 ${tab === 'issued' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}>Recorded & completed ({completedCount})</button><button type="button" onClick={() => { setTab('all'); setPage(1); }} className={`rounded px-4 py-2 ${tab === 'all' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}>All issued work</button><button type="button" onClick={loadRequests} disabled={busy} className="ml-auto inline-flex items-center gap-1 rounded px-3 py-2 text-slate-600 hover:bg-slate-50"><RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />Refresh</button></div>
    <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]"><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">Issued request queue</h3><span className="text-[10px] text-slate-500">{filteredRequests.length} records</span></div><div className="mt-3 space-y-2">{filteredRequests.map((request) => <button type="button" key={request._id} onClick={() => selectRequest(request._id)} className={`w-full rounded-md border p-3 text-left ${selectedId === request._id ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-blue-200'}`}><div className="flex items-center justify-between gap-2"><b className="text-[11px] text-slate-800">{request.requestCode || request.requestId}</b><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase text-slate-600">{request.status}</span></div><p className="mt-1 text-[10px] text-slate-600">{request.requester?.name || 'Requester'} · {request.department}</p><p className="mt-1 text-[9px] text-slate-400">Issued {formatDate(request.issuedAt || request.updatedAt)}</p></button>)}{!filteredRequests.length && <p className="rounded-md bg-slate-50 p-4 text-center text-[10px] text-slate-500">No issued requests are available in this view.</p>}</div></section>
      <section className="space-y-4"><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">Request verification</h3><button type="button" onClick={refreshSelected} disabled={!selectedRequest || busy} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[9px] font-bold text-slate-600"><RefreshCw className="h-3 w-3" />Update</button></div>{selectedRequest ? <div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Request" value={selectedRequest.requestCode || selectedRequest.requestId} /><Field label="Requester" value={selectedRequest.requester?.name} /><Field label="Department" value={selectedRequest.department} /><Field label="Storekeeper" value={selectedRequest.assignedStorekeeper?.name || 'Assigned storekeeper'} /><Field label="Status" value={selectedRequest.status} /><Field label="Issued quantity" value={`${issuedTotal} total units`} /></div> : <p className="mt-3 text-[10px] text-slate-500">Select a request to inspect its issued result.</p>}</section>
        {selectedRequest && <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-sm font-extrabold">Transaction and document actions</h3><div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Issued item"><select value={selectedLine?._id || ''} onChange={(event) => { setSelectedLineId(event.target.value); const line = selectedRequest.items?.find((entry) => entry._id === event.target.value); setQuantity(line?.issuedQuantity?.toString() || ''); }} className="mt-1.5 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px]">{(selectedRequest.items || []).map((line) => <option key={line._id} value={line._id}>{line.item?.name || line.item?.code || 'Issued item'} · issued {line.issuedQuantity}</option>)}</select></Field><Field label="Quantity to record"><input type="number" min="1" max={selectedLine?.issuedQuantity || 1} value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1.5 h-8 w-full rounded-md border border-slate-200 px-2 text-[10px]" /></Field></div><label className="mt-3 block text-[10px] font-bold text-slate-700">Clerk notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Record verification notes" className="mt-1.5 min-h-16 w-full rounded-md border border-slate-200 p-2 text-[10px]" /></label><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={recordTransaction} disabled={busy || selectedRequest.status !== 'issued'} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-2 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 className="h-3.5 w-3.5" />Record transaction</button><button type="button" onClick={generateDocument} disabled={busy || !transaction} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 text-[10px] font-bold text-blue-700 disabled:opacity-50"><FileText className="h-3.5 w-3.5" />Generate document</button><button type="button" onClick={fileDocument} disabled={busy || !transaction} className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50"><Save className="h-3.5 w-3.5" />Save / file</button><button type="button" onClick={downloadDocument} disabled={busy || !document} className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50"><Download className="h-3.5 w-3.5" />Download</button><button type="button" onClick={refreshSelected} disabled={busy} className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50"><View className="h-3.5 w-3.5" />View / update</button></div></section>}
      </section>
    </section>
    <DashboardPagination page={currentPage} pageCount={pageCount} total={allFilteredRequests.length} pageSize={pageSize} onPageChange={setPage} />
    {(notice || error) && <p className={`rounded-md px-3 py-2 text-[10px] font-semibold ${error ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`} role="status">{error || notice}</p>}
  </div>;
}