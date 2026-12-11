import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, Download, Eye, MapPin, Package, Search, TriangleAlert, X } from 'lucide-react';
import api from '../../services/api';
import downloadBlob from '../../utils/download';
import DashboardPagination from '../dashboards/DashboardPagination';

const quantityToReorder = (item) => Math.max(1, Number(item[6] || 0) - Number(item[4] || 0) + 1);
const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

function Metric({ label, value, detail, Icon, tone }) {
  return <article className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div><p className={`text-[10px] font-bold uppercase text-slate-500`}>{label}</p><p className={`mt-2 text-2xl font-extrabold ${tone}`}>{value}</p><p className="mt-1 text-[10px] text-slate-500">{detail}</p></div><Icon className={`mt-1 h-5 w-5 ${tone}`} /></article>;
}

function formatUpdated(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleString();
}

export default function LowStockItemsWorkspace({ onCancel, liveItems = [], user }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [location, setLocation] = useState('All locations');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState(null);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [orderQuantities, setOrderQuantities] = useState({});
  const [purpose, setPurpose] = useState('Replenish low-stock inventory.');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const pageSize = 10;

  const categories = useMemo(() => [...new Set(liveItems.map((item) => item[2]).filter(Boolean))].sort(), [liveItems]);
  const locations = useMemo(() => [...new Set(liveItems.map((item) => item[7]).filter(Boolean))].sort(), [liveItems]);
  const filteredItems = useMemo(() => liveItems.filter((item) => {
    const itemText = `${item[0]} ${item[1]} ${item[2]} ${item[3]} ${item[7] || ''}`.toLowerCase();
    const matchesStatus = status === 'All' || (status === 'Out of stock' ? Number(item[4]) <= 0 : Number(item[4]) > 0);
    return itemText.includes(search.trim().toLowerCase())
      && (category === 'All categories' || item[2] === category)
      && (location === 'All locations' || (item[7] || 'Unassigned') === location)
      && matchesStatus;
  }), [liveItems, search, category, location, status]);
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalUnits = liveItems.reduce((sum, item) => sum + Number(item[4] || 0), 0);
  const reorderUnits = liveItems.reduce((sum, item) => sum + quantityToReorder(item), 0);
  const outOfStockCount = liveItems.filter((item) => Number(item[4]) <= 0).length;
  const resetFilters = () => { setSearch(''); setCategory('All categories'); setLocation('All locations'); setStatus('All'); setPage(1); };

  const exportItems = () => {
    if (!filteredItems.length) return;
    const rows = [
      ['Item code', 'Item name', 'Category', 'Unit', 'Current stock', 'Minimum stock', 'Reorder level', 'Suggested order quantity', 'Location', 'Last updated'],
      ...filteredItems.map((item) => [item[0], item[1], item[2], item[3], item[4], item[5], item[6], quantityToReorder(item), item[7] || 'Unassigned', formatUpdated(item[8])]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    downloadBlob(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }), 'bdu-low-stock-items.csv');
    setNotice(`${filteredItems.length} filtered low-stock items exported.`);
    setError('');
  };

  const openPurchaseRequest = () => {
    if (!pageItems.length) return;
    setSelectedCodes(pageItems.map((item) => item[0]));
    setOrderQuantities(Object.fromEntries(pageItems.map((item) => [item[0], String(quantityToReorder(item))])));
    setPurpose('Replenish low-stock inventory.');
    setNotice('');
    setError('');
    setPurchaseOpen(true);
  };

  const submitPurchaseRequest = async (event) => {
    event.preventDefault();
    const selectedItems = pageItems.filter((item) => selectedCodes.includes(item[0]));
    if (!selectedItems.length) {
      setError('Select at least one item for the sourcing request.');
      return;
    }
    if (!purpose.trim()) {
      setError('Add a reason for this replenishment request.');
      return;
    }
    const orderLines = selectedItems.map((item) => ({ item, quantity: Number(orderQuantities[item[0]]) }));
    if (orderLines.some(({ quantity }) => !Number.isInteger(quantity) || quantity < 1)) {
      setError('Requested quantities must be positive whole numbers.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const subject = `Material sourcing request: Low-stock replenishment (${new Date().toLocaleDateString()})`;
      const message = [
        'Storekeeper low-stock replenishment request',
        `Purpose: ${purpose.trim()}`,
        '',
        ...orderLines.map(({ item, quantity }) => `Material: ${item[1]} | Code: ${item[0]} | Request quantity: ${quantity} ${item[3]} | Current stock: ${item[4]} ${item[3]} | Reorder level: ${item[6]} ${item[3]} | Location: ${item[7] || 'Unassigned'}`),
        '',
        'This is a sourcing approval request; it does not create a vendor purchase order or change inventory.',
      ].join('\n');
      const response = await api.post('/support', {
        name: user?.name || 'Storekeeper',
        email: user?.email || '',
        department: user?.department || 'Store',
        employeeId: user?.employeeId,
        subject,
        message,
        source: 'Contact',
        priority: orderLines.some(({ item }) => Number(item[4]) <= 0) ? 'Urgent' : 'Normal',
      });
      const ticketId = response.data?.data?.id;
      setPurchaseOpen(false);
      setSelectedCodes([]);
      setNotice(`Sourcing request${ticketId ? ` #${ticketId.slice(-8)}` : ''} sent to Admin for review.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The sourcing request could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 pb-24 lg:p-7 lg:pb-24">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-emerald-700">Dashboard / Stock Alerts / Low Stock Items</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Low Stock Items</h2><p className="text-[11px] text-slate-500">Replenishment candidates from live inventory. Creating a request does not adjust stock.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></header>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Low-stock items" value={liveItems.length} detail="At or below reorder level" Icon={TriangleAlert} tone="text-amber-700" /><Metric label="On-hand units" value={totalUnits.toLocaleString()} detail="Across listed items" Icon={Package} tone="text-blue-700" /><Metric label="Suggested replenishment" value={reorderUnits.toLocaleString()} detail="Units to move above reorder level" Icon={ClipboardList} tone="text-emerald-700" /><Metric label="Out of stock" value={outOfStockCount} detail="Needs urgent review" Icon={AlertTriangle} tone="text-rose-700" /></section>
    <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
      <label className="relative text-[10px] font-bold text-slate-600"><span className="sr-only">Search low-stock items</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search code, item, category or location" className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs font-normal" /></label>
      <label className="text-[10px] font-bold text-slate-600">Category<select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"><option>All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="text-[10px] font-bold text-slate-600">Location<select value={location} onChange={(event) => { setLocation(event.target.value); setPage(1); }} className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"><option>All locations</option>{locations.map((value) => <option key={value}>{value}</option>)}<option>Unassigned</option></select></label>
      <label className="text-[10px] font-bold text-slate-600">Stock<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"><option>All</option><option>Low stock</option><option>Out of stock</option></select></label>
      <button type="button" onClick={resetFilters} className="self-end rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-50">Reset</button>
    </section>
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-800">{error}</p>}
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div><h3 className="text-xs font-extrabold text-emerald-800">Low Stock Items List</h3><p className="mt-1 text-[10px] text-slate-500">{filteredItems.length} matching items</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={exportItems} disabled={!filteredItems.length} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"><Download className="h-3.5 w-3.5" />Export filtered CSV</button><button type="button" onClick={openPurchaseRequest} disabled={!filteredItems.length} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"><ClipboardList className="h-3.5 w-3.5" />Create purchase request</button></div></div>
      {filteredItems.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['Item code', 'Item name', 'Category', 'Unit', 'Current stock', 'Minimum', 'Reorder level', 'Location', 'Status', 'Last updated', 'Details'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{pageItems.map((item) => { const outOfStock = Number(item[4]) <= 0; return <tr key={item[0]} className="border-t border-slate-100 hover:bg-emerald-50/30"><td className="px-3 py-2.5 font-semibold">{item[0]}</td><td className="px-3 py-2.5 font-semibold">{item[1]}</td><td className="px-3 py-2.5">{item[2]}</td><td className="px-3 py-2.5">{item[3]}</td><td className={`px-3 py-2.5 font-extrabold ${outOfStock ? 'text-rose-700' : 'text-amber-700'}`}>{item[4]}</td><td className="px-3 py-2.5">{item[5]}</td><td className="px-3 py-2.5">{item[6]}</td><td className="px-3 py-2.5"><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-slate-400" />{item[7] || 'Unassigned'}</span></td><td className="px-3 py-2.5"><span className={`rounded px-2 py-1 text-[9px] font-bold ${outOfStock ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{outOfStock ? 'Out of stock' : 'Low stock'}</span></td><td className="whitespace-nowrap px-3 py-2.5">{formatUpdated(item[8])}</td><td className="px-3 py-2.5"><button type="button" onClick={() => setDetails(item)} className="rounded border border-emerald-200 p-1.5 text-emerald-800 hover:bg-emerald-50" aria-label={`View ${item[1]} details`}><Eye className="h-4 w-4" /></button></td></tr>; })}</tbody></table></div> : <div className="p-8 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" /><p className="mt-2 text-sm font-bold text-slate-800">No low-stock items match these filters</p><p className="mt-1 text-xs text-slate-500">Reset the filters to review all reported replenishment candidates.</p></div>}
      <DashboardPagination page={currentPage} pageCount={pageCount} total={filteredItems.length} pageSize={pageSize} onPageChange={setPage} />
    </section>
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4"><div><p className="text-[11px] font-bold text-slate-800">Sourcing workflow</p><p className="mt-1 text-[10px] text-slate-600">Requests are sent to Admin for review. Inventory changes only after stock is received and recorded.</p></div><span className="text-[10px] font-semibold text-amber-900">No stock is changed by this request.</span></section>
    {details && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDetails(null)}><section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="low-stock-detail-title"><header className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Inventory detail</p><h3 id="low-stock-detail-title" className="mt-1 text-lg font-extrabold text-slate-900">{details[1]}</h3><p className="mt-1 text-xs text-slate-500">{details[0]} · {details[2]}</p></div><button type="button" onClick={() => setDetails(null)} aria-label="Close item details" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button></header><dl className="mt-4 grid grid-cols-2 gap-3 text-xs">{[['Current stock', `${details[4]} ${details[3]}`], ['Minimum stock', `${details[5]} ${details[3]}`], ['Reorder level', `${details[6]} ${details[3]}`], ['Suggested order', `${quantityToReorder(details)} ${details[3]}`], ['Location', details[7] || 'Unassigned'], ['Last updated', formatUpdated(details[8])]].map(([label, value]) => <div key={label} className="rounded-lg border border-slate-100 p-3"><dt className="text-[10px] text-slate-500">{label}</dt><dd className="mt-1 font-bold text-slate-800">{value}</dd></div>)}</dl><div className="mt-5 flex justify-end"><button type="button" onClick={() => setDetails(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">Close</button></div></section></div>}
    {purchaseOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && setPurchaseOpen(false)}><form onSubmit={submitPurchaseRequest} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="purchase-request-title"><header className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Admin sourcing review</p><h3 id="purchase-request-title" className="mt-1 text-xl font-extrabold text-slate-900">Create purchase request</h3><p className="mt-1 text-[11px] leading-5 text-slate-500">Choose items and quantities. This creates an auditable sourcing ticket; it does not place a vendor order or change inventory.</p></div><button type="button" onClick={() => setPurchaseOpen(false)} disabled={busy} aria-label="Close purchase request" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-4 w-4" /></button></header><label className="mt-4 block text-xs font-bold text-slate-700">Request purpose<textarea value={purpose} onChange={(event) => setPurpose(event.target.value)} maxLength={1000} required rows="2" className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-xs font-normal" /></label><div className="mt-4 overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[560px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr><th className="px-3 py-2">Include</th><th className="px-3 py-2">Material</th><th className="px-3 py-2">On hand</th><th className="px-3 py-2">Order quantity</th></tr></thead><tbody>{pageItems.map((item) => <tr key={item[0]} className="border-t border-slate-100"><td className="px-3 py-2"><input type="checkbox" checked={selectedCodes.includes(item[0])} onChange={() => setSelectedCodes((current) => current.includes(item[0]) ? current.filter((code) => code !== item[0]) : [...current, item[0]])} aria-label={`Include ${item[1]} in purchase request`} /></td><td className="px-3 py-2 font-semibold">{item[1]} <span className="font-normal text-slate-500">({item[0]})</span></td><td className="px-3 py-2">{item[4]} {item[3]}</td><td className="px-3 py-2"><input type="number" min="1" step="1" value={orderQuantities[item[0]] || ''} onChange={(event) => setOrderQuantities((current) => ({ ...current, [item[0]]: event.target.value }))} disabled={!selectedCodes.includes(item[0])} aria-label={`Order quantity for ${item[1]}`} className="h-8 w-28 rounded border border-slate-200 px-2 disabled:bg-slate-50" /></td></tr>)}</tbody></table></div><p className="mt-3 text-[10px] text-slate-500">This request covers the current page only. Suggested quantities bring each item just above its reorder level; confirm them before sending.</p><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setPurchaseOpen(false)} disabled={busy} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">Cancel</button><button type="submit" disabled={busy || !selectedCodes.length} className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busy ? 'Sending...' : `Send ${selectedCodes.length} item${selectedCodes.length === 1 ? '' : 's'} to Admin`}</button></div></form></div>}
  </div>;
}
