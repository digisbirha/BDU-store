import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, Printer, RefreshCw, Search, Undo2 } from 'lucide-react';
import { getClerkQueue, getRequest, returnRequestForCorrection, verifyRequest } from '../../services/requestService';

const statusLabels = {
  pending_clerk_verification: 'Pending Verification', returned_for_correction: 'Returned for Correction', submitted: 'Awaiting Head Approval',
  approved_head: 'Approved', rejected_head: 'Rejected', authorized: 'Authorized - Verify', assigned: 'Assigned to Storekeeper',
  ready: 'Ready for Issue', partially_issued: 'Partially Issued', issued: 'Issued', transaction_recorded: 'Transaction Recorded', completed: 'Completed',
};
const statusStyles = { pending_clerk_verification: 'bg-amber-50 text-amber-700', returned_for_correction: 'bg-orange-50 text-orange-700', approved_head: 'bg-emerald-50 text-emerald-700', authorized: 'bg-teal-50 text-teal-700', assigned: 'bg-sky-50 text-sky-700', ready: 'bg-sky-50 text-sky-700', issued: 'bg-blue-50 text-blue-700', completed: 'bg-blue-50 text-blue-700', rejected_head: 'bg-rose-50 text-rose-700' };
const statusLabel = (status) => statusLabels[status] || status || 'Unknown';
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : '-';
const errorMessage = (error, fallback) => error.response?.data?.message || fallback;
const escapeHtml = (value) => String(value ?? '-').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
const formatCurrency = (value) => Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const costLabel = (value) => Number(value) > 0 ? `${formatCurrency(value)} ETB` : 'Cost not configured';

function StatusBadge({ status }) {
  return <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${statusStyles[status] || 'bg-slate-100 text-slate-600'}`}>{statusLabel(status)}</span>;
}

function RequestDetail({ request, onVerify, onReturn, onPrint, busy }) {
  const summary = request.quantitySummary || {};
  const canVerify = ['pending_clerk_verification', 'authorized'].includes(request.status);
  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">Request detail</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">{request.requestId}</h2><p className="mt-1 text-[11px] text-slate-500">{request.requestTitle || request.purpose || 'Material request'}</p></div><StatusBadge status={request.status} /></div>
    <dl className="mt-5 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4"><div><dt className="text-slate-500">Employee</dt><dd className="font-bold">{request.requester?.name || 'Unknown'}</dd></div><div><dt className="text-slate-500">Employee ID</dt><dd className="font-bold">{request.requester?.employeeId || 'Not assigned'}</dd></div><div><dt className="text-slate-500">Department</dt><dd className="font-bold">{request.department || 'Unassigned'}</dd></div><div><dt className="text-slate-500">Created</dt><dd className="font-bold">{formatDate(request.requestDate || request.createdAt)}</dd></div><div><dt className="text-slate-500">Requested</dt><dd className="font-bold">{summary.requestedQuantity || 0}</dd></div><div><dt className="text-slate-500">Approved</dt><dd className="font-bold">{summary.approvedQuantity || 0}</dd></div><div><dt className="text-slate-500">Issued</dt><dd className="font-bold">{summary.issuedQuantity || 0}</dd></div><div><dt className="text-slate-500">Remaining</dt><dd className="font-bold">{summary.remainingQuantity || 0}</dd></div></dl>
    <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{['Material', 'Code', 'Requested', 'Approved', 'Issued', 'Remaining'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{(request.items || []).map((line) => <tr key={line._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{line.item?.name || 'Unknown item'}</td><td className="px-3 py-3 text-slate-500">{line.item?.code || '-'}</td><td className="px-3 py-3">{line.requestedQuantity || 0}</td><td className="px-3 py-3">{line.approvedQuantity || 0}</td><td className="px-3 py-3">{line.issuedQuantity || 0}</td><td className="px-3 py-3 font-bold text-emerald-700">{line.remainingQuantity ?? 0}</td></tr>)}</tbody></table></div>
    <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={onPrint} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50"><Printer className="h-3.5 w-3.5" />Print requester form</button>{canVerify && <><button type="button" onClick={onReturn} disabled={busy} className="inline-flex items-center gap-1 rounded border border-orange-200 px-3 py-2 text-[10px] font-bold text-orange-700 hover:bg-orange-50 disabled:opacity-50"><Undo2 className="h-3.5 w-3.5" />Return for correction</button><button type="button" onClick={onVerify} disabled={busy} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"><CheckCircle2 className="h-3.5 w-3.5" />Verify request</button></>}</div>
  </section>;
}

export default function ClerkRecordTransactionView() {
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getClerkQueue();
      const nextRequests = Array.isArray(response.data?.data) ? response.data.data : [];
      setRequests(nextRequests);
      setSelected((current) => nextRequests.find((request) => request._id === current?._id) || nextRequests[0] || null);
      setNotice('');
    } catch (error) { setNotice(errorMessage(error, 'Unable to load the Clerk request queue.')); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadQueue(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadQueue]);
  const visibleRequests = useMemo(() => requests.filter((request) => `${request.requestId} ${request.requester?.name || ''} ${request.department || ''} ${statusLabel(request.status)}`.toLowerCase().includes(query.trim().toLowerCase())), [requests, query]);

  const selectRequest = async (request) => {
    setSelected(request);
    try { const response = await getRequest(request._id); setSelected(response.data?.data || request); } catch (error) { setNotice(errorMessage(error, 'The request details could not be loaded.')); }
  };

  const runAction = async (action) => {
    if (!selected || busy) return;
    if (action === 'return' && !window.confirm(`Return ${selected.requestId} for correction?`)) return;
    setBusy(true); setNotice('');
    try {
      const response = action === 'verify' ? await verifyRequest(selected._id) : await returnRequestForCorrection(selected._id, 'Returned by Clerk for correction.');
      setSelected(response.data?.data || selected);
      setNotice(action === 'verify' ? (selected.assignedStorekeeper ? `${selected.requestId} was verified and routed to the assigned Storekeeper.` : `${selected.requestId} was verified and is waiting for Property Admin assignment.`) : `${selected.requestId} was returned for correction.`);
      await loadQueue();
    } catch (error) { setNotice(errorMessage(error, 'The request action could not be completed.')); } finally { setBusy(false); }
  };

  const printRequesterForm = () => {
    if (!selected) return;
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) { setNotice('Allow pop-ups to print the requester form.'); return; }
    const rows = (selected.items || []).map((line, index) => {
      const item = line.item || {};
      const approvedQuantity = Number(line.approvedQuantity || 0);
      const unitCost = Number(item.unitCost || 0);
      const isFixedAsset = item.materialType === 'non_consumable';
      const assetReference = isFixedAsset ? 'Storekeeper entry required' : 'N/A';
      const itemTypeLabel = isFixedAsset ? 'FIXED ASSET' : 'CONSUMABLE';
      return `<tr style="font-size:14px;line-height:1.45;border-bottom:2px solid #b8d8ee"><td style="padding:13px;border-right:1px solid #b8d8ee">${index + 1}</td><td style="padding:13px;border-right:1px solid #b8d8ee"><strong>${escapeHtml(item.name || 'Item')}</strong><small>${escapeHtml(item.code || '')}</small><small>${itemTypeLabel}</small></td><td style="padding:13px;border-right:1px solid #b8d8ee">${escapeHtml(assetReference)}</td><td style="padding:13px;border-right:1px solid #b8d8ee">${escapeHtml(item.unit || '-')}</td><td style="padding:13px;border-right:1px solid #b8d8ee">${line.requestedQuantity || 0}</td><td style="padding:13px;border-right:1px solid #b8d8ee">${approvedQuantity}</td><td style="padding:13px;border-right:1px solid #b8d8ee">${escapeHtml(costLabel(unitCost))}</td><td style="padding:13px">${escapeHtml(costLabel(approvedQuantity * unitCost))}</td></tr>`;
    }).join('');
    const totalCost = (selected.items || []).reduce((total, line) => total + Number(line.approvedQuantity || 0) * Number(line.item?.unitCost || 0), 0);
    const hasMissingCost = (selected.items || []).some((line) => Number(line.item?.unitCost || 0) <= 0);
    const totalLabel = hasMissingCost ? 'Cost not configured' : `${formatCurrency(totalCost)} ETB`;
    printWindow.document.write(`<html><head><title>BDU Smart Store - ${escapeHtml(selected.requestId)}</title><style>@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#17324d;margin:0;background:#fff}header{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #1674b8;padding:0 0 14px}header .brand{text-align:left}header .brand strong{display:block;color:#0b4f86;font-size:11px;letter-spacing:1.5px}h1{font-size:24px;letter-spacing:.5px;margin:5px 0;color:#0a2f55}h2{font-size:12px;letter-spacing:2px;margin:0;color:#55718d}.badge{border:1px solid #b9d8ec;border-radius:20px;color:#0b609b;padding:8px 14px;font-weight:bold;font-size:11px}.meta{display:grid;grid-template-columns:repeat(3,1fr);margin-top:18px;border:1px solid #cbd8e2;border-radius:6px;overflow:hidden}.meta div{padding:10px 12px;background:#f5f9fc;border-right:1px solid #cbd8e2;border-bottom:1px solid #cbd8e2}.meta div:nth-child(3n){border-right:0}table{width:100%;border-collapse:separate;border-spacing:0;margin-top:18px;font-size:11px;border:1px solid #b9cddd;border-radius:6px;overflow:hidden}th,td{border-right:1px solid #cbd8e2;border-bottom:1px solid #cbd8e2;padding:9px;text-align:left}th{background:#0e4775;color:white;font-size:10px;letter-spacing:.5px;text-transform:uppercase}tr:last-child td{border-bottom:0}th:last-child,td:last-child{border-right:0}td:nth-child(5),td:nth-child(6),td:nth-child(7),td:nth-child(8){text-align:right}td:nth-child(3){color:#516b82;font-size:10px}small{display:block;color:#6b8297;margin-top:4px;font-size:9px}.total{margin:14px 0 0 auto;padding:11px 14px;width:max-content;border-radius:5px;background:#eaf5fb;color:#0b4f86;font-size:13px;font-weight:bold}.note{margin-top:16px;padding:11px 14px;background:#f5f8fb;border-left:4px solid #1674b8;font-size:10px;line-height:1.5}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:80px;margin-top:52px}.line{border-top:1px solid #17324d;padding-top:9px;font-weight:bold;color:#304d67}.footer{margin-top:30px;border-top:1px solid #d5e0e8;padding-top:8px;color:#71859a;font-size:9px;display:flex;justify-content:space-between}</style></head><body><header><div class="brand"><strong>BAHIR DAR UNIVERSITY</strong><h1>BDU SMART STORE</h1><h2>ASSET AND MATERIAL VERIFICATION FORM</h2></div><span class="badge">OFFICIAL STORE RECORD</span></header><div class="meta"><div><b>Request:</b> ${escapeHtml(selected.requestId)}</div><div><b>Employee:</b> ${escapeHtml(selected.requester?.name || '-')}</div><div><b>Employee ID:</b> ${escapeHtml(selected.requester?.employeeId || '-')}</div><div><b>Department:</b> ${escapeHtml(selected.department || 'Unassigned')}</div><div><b>Created:</b> ${escapeHtml(formatDate(selected.requestDate || selected.createdAt))}</div><div><b>Status:</b> ${escapeHtml(statusLabel(selected.status))}</div></div><table><thead><tr><th>#</th><th>Material / Asset</th><th>Asset Tag / Serial No.</th><th>Unit</th><th>Requested</th><th>Approved</th><th>Unit Cost</th><th>Total Cost</th></tr></thead><tbody>${rows || '<tr><td colspan="8">No items</td></tr>'}</tbody></table><p class="total">Approved Total: ${escapeHtml(totalLabel)}</p><p class="note"><b>Asset control:</b> For fixed assets, the Storekeeper must record the actual asset tag and serial number before issue. <b>Cost control:</b> “Cost not configured” means the catalog item has no approved unit cost yet; no price has been invented on this form.</p><div class="signatures"><div class="line">Storekeeper signature / date</div><div class="line">User signature / date</div></div><div class="footer"><span>BDU Smart Store · Controlled operational document</span><span>${escapeHtml(selected.requestId)}</span></div><script>window.onload=()=>window.print()</script></body></html>`);
    printWindow.document.head.insertAdjacentHTML('beforeend', '<style>@page{size:A4 landscape !important;margin:8mm}body{min-height:190mm;font-size:13px}header{padding-bottom:18px}header .brand strong{font-size:13px}h1{font-size:28px}h2{font-size:14px}.badge{font-size:13px;padding:10px 16px}.meta{margin-top:22px}.meta div{padding:13px 15px;font-size:13px}table{margin-top:22px;font-size:13px}th{font-size:12px;padding:12px}td{padding:13px!important}small{font-size:10px}.total{margin-top:18px;padding:14px 18px;font-size:15px}.note{margin-top:20px;padding:14px 16px;font-size:12px}.signatures{margin-top:78px;gap:100px}.line{padding-top:11px;font-size:13px}.footer{margin-top:38px;font-size:10px}</style>');
    printWindow.document.close();
  };

  return <div className="mx-auto max-w-[1240px] space-y-4 p-4 lg:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold text-blue-700">Clerk workspace · Request records</p><h1 className="mt-1 text-2xl font-extrabold text-[#102b50]">Record Requests</h1><p className="mt-1 text-[11px] text-slate-500">Review, verify, return, and print live material requests.</p></div><button type="button" onClick={() => void loadQueue()} disabled={loading} className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold disabled:opacity-50"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />Refresh</button></div>{notice && <p role="status" className="rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">{notice}</p>}<section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><label className="relative block max-w-lg"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search request ID, employee, department, or status" className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-400" /></label><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{['Request', 'Employee', 'Department', 'Status', 'Created', 'Action'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="6" className="py-10 text-center text-slate-500">Loading requests...</td></tr> : visibleRequests.length ? visibleRequests.map((request) => <tr key={request._id} onClick={() => void selectRequest(request)} className={`cursor-pointer border-t border-slate-100 ${selected?._id === request._id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}><td className="px-3 py-3 font-bold">{request.requestId}</td><td className="px-3 py-3">{request.requester?.name || '-'}</td><td className="px-3 py-3">{request.department || '-'}</td><td className="px-3 py-3"><StatusBadge status={request.status} /></td><td className="px-3 py-3">{formatDate(request.requestDate || request.createdAt)}</td><td className="px-3 py-3"><button type="button" onClick={(event) => { event.stopPropagation(); void selectRequest(request); }} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50"><FileText className="h-3.5 w-3.5" />View</button></td></tr>) : <tr><td colSpan="6" className="py-10 text-center text-slate-500">No requests match this search.</td></tr>}</tbody></table></div></section>{selected && <RequestDetail request={selected} busy={busy} onPrint={printRequesterForm} onVerify={() => void runAction('verify')} onReturn={() => void runAction('return')} />}</div>;
}
