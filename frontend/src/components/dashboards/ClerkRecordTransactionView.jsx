import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, Printer, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import {
  confirmRequestPrint,
  getClerkPrintHistory,
  getClerkPrintQueue,
  getRequest,
  printForStorekeeper,
} from '../../services/requestService';

const responseData = (response) => response?.data?.data ?? [];
const errorMessage = (error, fallback) => error?.response?.data?.message || fallback;
const requestCode = (request) => request.requestCode || request.requestId || 'Request';
const formatDate = (value) => value ? new Date(value).toLocaleString() : '-';
const statusLabel = (status) => status || 'Unknown';

function StatusBadge({ status }) {
  const tone = status === 'Pending Clerk Printing'
    ? 'bg-amber-50 text-amber-700'
    : status === 'Pending Storekeeper Processing'
      ? 'bg-blue-50 text-blue-700'
      : 'bg-emerald-50 text-emerald-700';
  return <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${tone}`}>{statusLabel(status)}</span>;
}

function RequestDetail({ request, busy, printing, canConfirm, onPreview, onPrint, onConfirm }) {
  const headName = request.headApprovedBy?.name || request.responsibleHead?.name || 'Department Head';
  const authorizedBy = request.authorizedBy?.name || 'Property Admin';
  const canOpenForm = request.status !== 'Pending Clerk Printing' || Boolean(request.assignedStorekeeper);

  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">Authorized request detail</p>
        <h2 className="mt-1 text-lg font-extrabold text-slate-900">{requestCode(request)}</h2>
        <p className="mt-1 text-[11px] text-slate-500">{request.purpose || request.justification || 'Material request'}</p>
      </div>
      <StatusBadge status={request.status} />
    </div>

    <dl className="mt-5 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
      <div><dt className="text-slate-500">Requester</dt><dd className="font-bold">{request.requester?.name || 'Unknown'}</dd></div>
      <div><dt className="text-slate-500">Employee ID</dt><dd className="font-bold">{request.requester?.employeeId || 'Not assigned'}</dd></div>
      <div><dt className="text-slate-500">Department</dt><dd className="font-bold">{request.department || 'Unassigned'}</dd></div>
      <div><dt className="text-slate-500">Request date</dt><dd className="font-bold">{formatDate(request.requestDate || request.createdAt)}</dd></div>
      <div><dt className="text-slate-500">Department Head approval</dt><dd className="font-bold">{headName}</dd></div>
      <div><dt className="text-slate-500">Head approval date</dt><dd className="font-bold">{formatDate(request.headApprovedAt)}</dd></div>
      <div><dt className="text-slate-500">Property Admin authorization</dt><dd className="font-bold">{authorizedBy}</dd></div>
      <div><dt className="text-slate-500">Authorization date</dt><dd className="font-bold">{formatDate(request.authorizedAt)}</dd></div>
      <div><dt className="text-slate-500">Assigned Storekeeper</dt><dd className="font-bold">{request.assignedStorekeeper?.name || 'Not assigned'}</dd></div>
      {request.clerkConfirmedAt && <>
        <div><dt className="text-slate-500">Clerk confirmation</dt><dd className="font-bold">{request.clerkConfirmedBy?.name || 'Clerk'}</dd></div>
        <div><dt className="text-slate-500">Printed / confirmed</dt><dd className="font-bold">{formatDate(request.clerkConfirmedAt)}</dd></div>
      </>}
    </dl>

    {request.headApprovalComments && <p className="mt-4 rounded-md bg-slate-50 p-3 text-xs"><b>Head comments:</b> {request.headApprovalComments}</p>}
    {request.authorizationComments && <p className="mt-2 rounded-md bg-blue-50 p-3 text-xs"><b>Property Admin comments:</b> {request.authorizationComments}</p>}
    {(request.purpose || request.justification) && <p className="mt-2 rounded-md bg-slate-50 p-3 text-xs"><b>Purpose / justification:</b> {request.purpose || request.justification}</p>}

    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
          <tr>{['Material', 'Code', 'Requested', 'Approved', 'Issued'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {(request.items || []).map((line) => <tr key={line._id} className="border-t border-slate-100">
            <td className="px-3 py-3 font-semibold">{line.item?.name || 'Unknown item'}</td>
            <td className="px-3 py-3 text-slate-500">{line.item?.code || '-'}</td>
            <td className="px-3 py-3">{line.requestedQuantity || 0}</td>
            <td className="px-3 py-3">{line.approvedQuantity || 0}</td>
            <td className="px-3 py-3">{line.issuedQuantity || 0}</td>
          </tr>)}
          {!request.items?.length && <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-500">No materials are recorded on this request.</td></tr>}
        </tbody>
      </table>
    </div>

    <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
      <button type="button" onClick={onPreview} disabled={busy || printing || !canOpenForm} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50">
        <FileText className="h-3.5 w-3.5" />Preview official form
      </button>
      <button type="button" onClick={onPrint} disabled={busy || printing || !canOpenForm} className="inline-flex items-center gap-1 rounded bg-blue-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-blue-800 disabled:opacity-50">
        <Printer className="h-3.5 w-3.5" />{printing ? 'Opening print dialog...' : 'Print official form'}
      </button>
      {request.status === 'Pending Clerk Printing' && <button type="button" onClick={onConfirm} disabled={busy || printing || !canConfirm || !canOpenForm} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50" title={canConfirm ? '' : 'Open the print dialog before confirming.'}>
        <CheckCircle2 className="h-3.5 w-3.5" />Confirm printed &amp; send to Storekeeper
      </button>}
    </div>
    {!request.assignedStorekeeper && request.status === 'Pending Clerk Printing' && <p className="mt-2 text-right text-[10px] text-amber-700">A Storekeeper must be assigned by Property Admin before the form can be processed.</p>}
    {request.status === 'Pending Clerk Printing' && !canConfirm && <p className="mt-2 text-right text-[10px] text-slate-500">Use “Print official form” before confirming. Opening or previewing the PDF does not change request status.</p>}
  </section>;
}

export default function ClerkRecordTransactionView() {
  const [requests, setRequests] = useState([]);
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [printingRequestId, setPrintingRequestId] = useState('');
  const [printDialogOpenedFor, setPrintDialogOpenedFor] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const [queueResponse, historyResponse] = await Promise.all([getClerkPrintQueue(), getClerkPrintHistory()]);
      const nextRequests = responseData(queueResponse);
      const nextHistory = responseData(historyResponse);
      setRequests(nextRequests);
      setHistory(nextHistory);
      setSelected((current) => [...nextRequests, ...nextHistory].find((request) => request._id === current?._id) || nextRequests[0] || nextHistory[0] || null);
      setNotice('');
    } catch (error) {
      setNotice(errorMessage(error, 'Unable to load authorized requests and printing history.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadQueue(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadQueue]);

  const sourceRequests = activeTab === 'pending' ? requests : history;
  const statusOptions = useMemo(() => [...new Set(sourceRequests.map((request) => request.status).filter(Boolean))], [sourceRequests]);
  const visibleRequests = useMemo(() => sourceRequests.filter((request) => {
    const matchesText = `${requestCode(request)} ${request.requester?.name || ''} ${request.department || ''} ${request.purpose || ''}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesText && (!statusFilter || request.status === statusFilter);
  }), [sourceRequests, query, statusFilter]);

  const selectRequest = async (request) => {
    setSelected(request);
    setPrintDialogOpenedFor('');
    try {
      const response = await getRequest(request._id);
      setSelected(response.data?.data || request);
    } catch (error) {
      setNotice(errorMessage(error, 'The authorized request details could not be loaded.'));
    }
  };

  const openOfficialForm = async (request, openPrintDialog) => {
    if (!request || busy) return;
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      setNotice('Allow pop-ups to preview or print the official form.');
      return;
    }
    setBusy(true);
    setPrintingRequestId(openPrintDialog ? request._id : '');
    setNotice('');
    try {
      const response = await printForStorekeeper(request._id);
      const url = URL.createObjectURL(response.data);
      if (openPrintDialog) {
        printWindow.addEventListener('load', () => {
          try {
            printWindow.focus();
            printWindow.print();
            setPrintDialogOpenedFor(request._id);
            setNotice('The print dialog was opened. Confirm only after the form has been printed.');
          } catch {
            setNotice("The PDF opened, but the print dialog could not be opened. Use the PDF viewer's print control, then try printing again.");
          } finally {
            setPrintingRequestId('');
          }
        }, { once: true });
      } else {
        setNotice(`${requestCode(request)} official form opened for preview. Its status is unchanged.`);
      }
      printWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      printWindow.close();
      setPrintingRequestId('');
      setNotice(errorMessage(error, 'The official form could not be opened.'));
    } finally {
      setBusy(false);
      if (!openPrintDialog) setPrintingRequestId('');
    }
  };

  const confirmPrinted = async () => {
    if (!selected || selected.status !== 'Pending Clerk Printing' || printDialogOpenedFor !== selected._id || busy) return;
    if (!window.confirm(`Confirm that the official form for ${requestCode(selected)} has been printed and send it to the assigned Storekeeper?`)) return;
    setBusy(true);
    setNotice('');
    try {
      const response = await confirmRequestPrint(selected._id);
      setSelected(response.data?.data || selected);
      setPrintDialogOpenedFor('');
      setActiveTab('history');
      setNotice(`${requestCode(selected)} was confirmed and sent to the assigned Storekeeper.`);
      await loadQueue();
    } catch (error) {
      setNotice(errorMessage(error, 'The printed form could not be confirmed.'));
    } finally {
      setBusy(false);
    }
  };

  return <div className="mx-auto max-w-[1240px] space-y-4 p-4 lg:p-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold text-blue-700">Clerk workspace · Authorized material requests</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#102b50]">Official Request Forms</h1>
        <p className="mt-1 text-[11px] text-slate-500">Only requests authorized by Property Admin appear here. Printing and status confirmation are separate actions.</p>
      </div>
      <button type="button" onClick={() => void loadQueue()} disabled={loading} className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold disabled:opacity-50">
        <RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />Refresh
      </button>
    </div>
    {notice && <p role="status" className="rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">{notice}</p>}
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
        <button type="button" onClick={() => { setActiveTab('pending'); setStatusFilter(''); }} className={`rounded-md px-3 py-2 text-[10px] font-bold ${activeTab === 'pending' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}>Awaiting print ({requests.length})</button>
        <button type="button" onClick={() => { setActiveTab('history'); setStatusFilter(''); }} className={`rounded-md px-3 py-2 text-[10px] font-bold ${activeTab === 'history' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}>Printing history ({history.length})</button>
        <ShieldCheck className="ml-auto h-4 w-4 text-emerald-600" aria-label="Property Admin authorized" />
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="relative block min-w-[230px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search request, requester, department, or purpose" className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-400" />
        </label>
        <label className="text-[10px] font-bold text-slate-600">Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="ml-2 h-9 min-w-48 rounded-md border border-slate-200 bg-white px-2 text-xs">
            <option value="">All statuses</option>
            {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{['Request', 'Requester', 'Department', 'Status', activeTab === 'pending' ? 'Authorized by' : 'Clerk', activeTab === 'pending' ? 'Authorized' : 'Confirmed printed', 'Action'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="7" className="py-10 text-center text-slate-500">Loading authorized requests...</td></tr>
              : visibleRequests.length ? visibleRequests.map((request) => <tr key={request._id} onClick={() => void selectRequest(request)} className={`cursor-pointer border-t border-slate-100 ${selected?._id === request._id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                <td className="px-3 py-3 font-bold">{requestCode(request)}</td>
                <td className="px-3 py-3">{request.requester?.name || '-'}</td>
                <td className="px-3 py-3">{request.department || '-'}</td>
                <td className="px-3 py-3"><StatusBadge status={request.status} /></td>
                <td className="px-3 py-3">{activeTab === 'pending' ? request.authorizedBy?.name || 'Property Admin' : request.clerkConfirmedBy?.name || '-'}</td>
                <td className="px-3 py-3">{formatDate(activeTab === 'pending' ? request.authorizedAt : request.clerkConfirmedAt)}</td>
                <td className="px-3 py-3"><button type="button" onClick={(event) => { event.stopPropagation(); void selectRequest(request); }} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50"><FileText className="h-3.5 w-3.5" />View</button></td>
              </tr>) : <tr><td colSpan="7" className="py-10 text-center text-slate-500">{activeTab === 'pending' ? 'No Property-Admin-authorized requests are awaiting Clerk printing.' : 'No forms have been confirmed as printed yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
    {selected && <RequestDetail
      request={selected}
      busy={busy}
      printing={printingRequestId === selected._id}
      canConfirm={printDialogOpenedFor === selected._id}
      onPreview={() => void openOfficialForm(selected, false)}
      onPrint={() => void openOfficialForm(selected, true)}
      onConfirm={() => void confirmPrinted()}
    />}
  </div>;
}
