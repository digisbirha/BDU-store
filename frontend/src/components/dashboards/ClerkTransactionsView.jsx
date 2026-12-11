import { useEffect, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, ChevronLeft, ChevronRight, Download, Eye, FileText, Package, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import transactionService from '../../services/transactionService';
import documentService from '../../services/documentService';
import { downloadBlob } from '../../utils/download';

const responseData = (response) => response?.data?.data ?? response?.data ?? [];
const errorMessage = (error) => error?.response?.data?.message || error?.response?.data?.error || 'Transactions could not be loaded.';
const formatDate = (value) => value ? new Date(value).toLocaleString() : '-';
const typeLabel = (value) => ({ in: 'Receive', out: 'Issue', adjustment: 'Adjustment', return: 'Return' }[value] || value || '-');
const itemLabel = (transaction) => transaction.item?.name || transaction.asset?.item?.name || transaction.item?.code || transaction.asset?.item?.code || 'Unlinked item';
const requestLabel = (transaction) => transaction.requestNumber || transaction.reference?.requestCode || 'Unlinked transaction';
const readTransactionPageSize = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('clerkSettings') || '{}');
    return ['10', '20', '50'].includes(stored.transactionPageSize) ? Number(stored.transactionPageSize) : 10;
  } catch {
    return 10;
  }
};

function Stat({ title, value, subtitle, tone, Icon }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div><p className={`text-[10px] font-bold ${tone}`}>{title}</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p><p className="mt-1 text-[10px] text-slate-500">{subtitle}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 ${tone}`}><Icon className="h-5 w-5" /></span></div></div>;
}

function Status({ value }) {
  const complete = ['completed', 'transaction_recorded'].includes(value);
  return <span className={`rounded px-2 py-1 text-[9px] font-bold ${complete ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{value || 'recorded'}</span>;
}

export default function ClerkTransactionsView() {
  const [transactions, setTransactions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', request: '', item: '', transactionType: '', status: '', from: '', to: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pageSize, setPageSize] = useState(readTransactionPageSize);

  const loadTransactions = async (page = pagination.page) => {
    setBusy(true); setError('');
    try {
      const params = { ...filters, page, limit: pageSize, requestSearch: filters.request, itemSearch: filters.item };
      delete params.request; delete params.item;
      const response = await transactionService.list(params);
      setTransactions(responseData(response)); setPagination(response.data?.pagination || { page, limit: pageSize, total: 0, pages: 0 });
    } catch (transactionError) { setError(errorMessage(transactionError)); } finally { setBusy(false); }
  };

  useEffect(() => { loadTransactions(1); }, [filters.search, filters.request, filters.item, filters.transactionType, filters.status, filters.from, filters.to, pageSize]);

  useEffect(() => {
    const syncSettings = () => { setPageSize(readTransactionPageSize()); };
    window.addEventListener('bdu:clerk-settings-updated', syncSettings);
    return () => window.removeEventListener('bdu:clerk-settings-updated', syncSettings);
  }, []);

  const updateFilter = (field, value) => setFilters((current) => ({ ...current, [field]: value }));
    const downloadRelated = async (transaction) => {
    if (!transaction?.relatedDocument?._id) return setError('This transaction has no related document.');
    try {
        const response = await documentService.downloadDocument(transaction.relatedDocument._id);
      downloadBlob(response.data, transaction.relatedDocument.originalName || transaction.relatedDocument.documentNumber || 'transaction-document');
    } catch (downloadError) { setError(errorMessage(downloadError)); }
  };

  const issueCount = transactions.filter((transaction) => transaction.transactionType === 'out').length;
  const quantityTotal = transactions.reduce((sum, transaction) => sum + (transaction.quantity || 0), 0);
  return <div className="mx-auto max-w-[1180px] space-y-4 p-4 lg:p-6">
    <div><p className="text-[10px] font-bold text-blue-700">Dashboard <span className="px-1 text-slate-400">/</span> Transactions</p><h2 className="mt-1 text-2xl font-extrabold text-[#102b50]">Transactions</h2><p className="mt-1 text-[11px] text-slate-500">Search and review authenticated store transaction records.</p></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat title="Total records" value={pagination.total} subtitle="Matching transactions" tone="text-blue-600" Icon={ArrowLeftRight} /><Stat title="Visible issues" value={issueCount} subtitle="On current page" tone="text-emerald-600" Icon={CheckCircle2} /><Stat title="Visible quantity" value={quantityTotal} subtitle="On current page" tone="text-orange-600" Icon={Package} /><Stat title="Clerk scope" value="Requests" subtitle="Operational records only" tone="text-purple-600" Icon={ShieldCheck} /></section>
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="text-[10px] font-bold lg:col-span-2"><span className="flex items-center gap-1"><Search className="h-3 w-3" />Search transactions</span><input value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Transaction number, actor, department, notes" className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-2 text-[10px]" /></label><label className="text-[10px] font-bold">Request<input value={filters.request} onChange={(event) => updateFilter('request', event.target.value)} placeholder="Request number" className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-2 text-[10px]" /></label><label className="text-[10px] font-bold">Item / asset<input value={filters.item} onChange={(event) => updateFilter('item', event.target.value)} placeholder="Item name or code" className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-2 text-[10px]" /></label><label className="text-[10px] font-bold">Transaction type<select value={filters.transactionType} onChange={(event) => updateFilter('transactionType', event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px]"><option value="">All types</option><option value="out">Issue</option><option value="in">Receive</option><option value="adjustment">Adjustment</option><option value="return">Return</option></select></label><label className="text-[10px] font-bold">Status<select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px]"><option value="">All statuses</option><option value="issued">Issued</option><option value="transaction_recorded">Transaction recorded</option><option value="completed">Completed</option></select></label><label className="text-[10px] font-bold">From date<input type="date" value={filters.from} onChange={(event) => updateFilter('from', event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-2 text-[10px]" /></label><label className="text-[10px] font-bold">To date<input type="date" value={filters.to} onChange={(event) => updateFilter('to', event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-2 text-[10px]" /></label></div><div className="mt-3 flex justify-end"><button type="button" onClick={() => { setFilters({ search: '', request: '', item: '', transactionType: '', status: '', from: '', to: '' }); }} className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"><RefreshCw className="h-3.5 w-3.5" />Clear filters</button></div></section>
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h3 className="text-sm font-extrabold">Live transaction history</h3><span className="text-[10px] text-slate-500">{busy ? 'Loading...' : `${pagination.total} total`}</span></div><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['Transaction', 'Request', 'Item / asset', 'Quantity', 'Type', 'Performed by', 'Department', 'Date', 'Status', 'Document', 'View'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction._id} className={`border-t border-slate-100 ${selected?._id === transaction._id ? 'bg-blue-50' : ''}`}><td className="px-3 py-3 font-semibold text-slate-800">{transaction.transactionNumber || '-'}</td><td className="px-3 py-3 text-blue-700">{transaction.requestNumber || '-'}</td><td className="px-3 py-3">{transaction.item?.name || transaction.item?.code || '-'}{transaction.item?.materialType === 'non_consumable' && <span className="ml-1 text-[8px] text-slate-400">Asset</span>}</td><td className="px-3 py-3 font-semibold">{transaction.quantity}</td><td className="px-3 py-3">{typeLabel(transaction.transactionType)}</td><td className="px-3 py-3">{transaction.performedBy?.name || '-'}</td><td className="px-3 py-3">{transaction.department || '-'}</td><td className="px-3 py-3 whitespace-nowrap">{formatDate(transaction.transactionDate)}</td><td className="px-3 py-3"><Status value={transaction.status} /></td><td className="px-3 py-3">{transaction.relatedDocument ? <button type="button" onClick={() => { setSelected(transaction); downloadRelated(); }} className="inline-flex items-center gap-1 text-blue-700"><FileText className="h-3 w-3" />{transaction.relatedDocument.documentNumber || 'Open'}</button> : <span className="text-slate-400">-</span>}</td><td className="px-3 py-3"><button type="button" onClick={() => setSelected(transaction)} aria-label="View transaction" className="text-blue-700"><Eye className="h-4 w-4" /></button></td></tr>)}{!transactions.length && <tr><td colSpan="11" className="px-4 py-10 text-center text-[10px] text-slate-500">No transactions match the current filters.</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Page {pagination.page} of {pagination.pages || 1}</span><div className="flex gap-2"><button type="button" onClick={() => loadTransactions(pagination.page - 1)} disabled={busy || pagination.page <= 1} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 disabled:opacity-40"><ChevronLeft className="h-3 w-3" />Previous</button><button type="button" onClick={() => loadTransactions(pagination.page + 1)} disabled={busy || pagination.page >= pagination.pages} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next<ChevronRight className="h-3 w-3" /></button></div></div></section>
    {selected && <section className="rounded-lg border border-blue-100 bg-blue-50 p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold text-[#102b50]">Transaction details</h3><button type="button" onClick={() => setSelected(null)} className="text-[10px] font-bold text-slate-600">Close</button></div><div className="mt-3 grid gap-3 text-[10px] sm:grid-cols-2 lg:grid-cols-4"><p><b>Transaction:</b> {selected.transactionNumber}</p><p><b>Request:</b> {selected.requestNumber || '-'}</p><p><b>Item:</b> {selected.item?.name || selected.item?.code || '-'}</p><p><b>Quantity:</b> {selected.quantity}</p><p><b>Type:</b> {typeLabel(selected.transactionType)}</p><p><b>Performed by:</b> {selected.performedBy?.name || '-'}</p><p><b>Department:</b> {selected.department || '-'}</p><p><b>Date:</b> {formatDate(selected.transactionDate)}</p></div>{selected.relatedDocument && <button type="button" onClick={downloadRelated} className="mt-3 inline-flex items-center gap-1 rounded bg-white px-3 py-2 text-[10px] font-bold text-blue-700"><Download className="h-3.5 w-3.5" />Download related document</button>}</section>}
    {error && <p className="rounded-md bg-red-50 px-3 py-2 text-[10px] font-semibold text-red-700" role="alert">{error}</p>}
  </div>;
}