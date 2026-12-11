/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, CircleUserRound, FileText, FileWarning, LayoutDashboard, MapPin, Navigation, Package, Plus, RefreshCw, RotateCcw, Search, TriangleAlert, UserRound, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import inventoryService from '../../services/inventoryService';
import Pagination from '../../components/requester/Pagination';

const navigation = [['Dashboard', LayoutDashboard, '/dashboard'], ['New Request', Plus, '/requests/create'], ['My Requests', FileText, '/requests/my-requests'], ['Material Returns', RotateCcw, '/dashboard?section=material-returns'], ['Loss Reports', FileWarning, '/dashboard?section=loss-reports'], ['My Approvals', CheckCircle2, '/requests/my-approvals'], ['Items Catalog', Package, '/items/catalog'], ['Profile', UserRound, '/profile'], ['Notifications', Bell, '/notifications']];
const stateStyles = { Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200', 'Low stock': 'bg-amber-50 text-amber-700 ring-amber-200', 'Out of stock': 'bg-rose-50 text-rose-700 ring-rose-200' };
const getState = (entry) => entry.quantityOnHand <= 0 ? 'Out of stock' : entry.quantityOnHand <= entry.reorderLevel ? 'Low stock' : 'Available';
const getCategory = (entry) => entry.item?.category?.name || entry.item?.category || 'Uncategorized';
const getName = (entry) => entry.item?.name || 'Unnamed material';
const dateLabel = (value) => value ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : 'Not available';
const catalogImageUrls = {
  paper: 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=640&q=80',
  pen: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=640&q=80',
  fluid: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=640&q=80',
  chalk: 'https://images.unsplash.com/photo-1531346680769-a1d79b57de5c?auto=format&fit=crop&w=640&q=80',
  cleaning: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=640&q=80',
  computer: 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=640&q=80',
  tape: 'https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=640&q=80',
  paperPack: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=640&q=80',
};
const getCatalogImage = (entryOrText) => {
  if (typeof entryOrText !== 'string' && entryOrText.item?.imageUrl) {
    try {
      const imageUrl = new URL(entryOrText.item.imageUrl);
      if (imageUrl.protocol === 'https:') return imageUrl.href;
    } catch {
      // Invalid custom URLs use the curated product-photo fallback below.
    }
  }
  const text = typeof entryOrText === 'string'
    ? entryOrText.toLowerCase()
    : `${entryOrText.item?.name || ''} ${entryOrText.item?.code || ''} ${getCategory(entryOrText)}`.toLowerCase();
  if (text.includes('off-paper-a4') || text.includes('copy paper')) return catalogImageUrls.paper;
  if (text.includes('off-pen-blue') || text.includes('ballpoint')) return catalogImageUrls.pen;
  if (text.includes('fac-brake-fluid') || text.includes('brake fluid')) return catalogImageUrls.fluid;
  if (text.includes('fac-car-engine-oil') || text.includes('engine oil')) return catalogImageUrls.fluid;
  if (text.includes('lab-chalk') || text.includes('chalk')) return catalogImageUrls.chalk;
  if (text.includes('fac-clean-liquid') || text.includes('cleaning liquid')) return catalogImageUrls.cleaning;
  if (text.includes('it-mouse') || text.includes('computer mouse')) return catalogImageUrls.computer;
  if (text.includes('fac-electrical-tape') || text.includes('electrical tape')) return catalogImageUrls.tape;
  if (text.includes('off-envelope-a4') || text.includes('envelope')) return catalogImageUrls.paperPack;
  if (text.includes('lab-graph-paper') || text.includes('graph paper')) return catalogImageUrls.paperPack;
  if (text.includes('mouse') || text.includes('keyboard') || text.includes('computer')) return catalogImageUrls.computer;
  if (text.includes('pen')) return catalogImageUrls.pen;
  if (text.includes('brake') || text.includes('oil') || text.includes('fluid')) return catalogImageUrls.fluid;
  if (text.includes('chalk')) return catalogImageUrls.chalk;
  if (text.includes('clean')) return catalogImageUrls.cleaning;
  if (text.includes('tape')) return catalogImageUrls.tape;
  if (text.includes('envelope') || text.includes('graph')) return catalogImageUrls.paperPack;
  return catalogImageUrls.paper;
};

function StockBadge({ value }) { return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${stateStyles[value]}`}>{value}</span>; }
function ItemDetails({ entry, onClose, onRequest }) {
  const item = entry.item || {};
  const state = getState(entry);
  const canRequest = state !== 'Out of stock' && Boolean(item._id);
  const [position, setPosition] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);
  const location = String(entry.location || '').trim();
  const hasSavedLocation = location && !/not yet stocked|unassigned/i.test(location);
  const destination = [location, getCategory(entry), 'Bahir Dar University, Ethiopia'].filter(Boolean).join(', ');
  const mapUrl = new URL('https://www.google.com/maps/dir/');
  mapUrl.searchParams.set('api', '1');
  mapUrl.searchParams.set('destination', destination);
  if (position) mapUrl.searchParams.set('origin', `${position.latitude},${position.longitude}`);

  const locateMe = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location access is not supported by this browser. You can still search the saved store location on the map.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ latitude: coords.latitude, longitude: coords.longitude });
        setLocationError('');
        setLocating(false);
      },
      (error) => {
        setLocationError(error.code === error.PERMISSION_DENIED
          ? 'Location permission was denied. Allow it in your browser to get directions from your current position.'
          : 'Could not determine your current position. You can still search the saved store location on the map.');
        setLocating(false);
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 },
    );
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="item-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Catalog item details</p><h2 id="item-detail-title" className="mt-1 text-xl font-extrabold text-slate-900">{getName(entry)}</h2><p className="mt-1 text-xs text-slate-500">{item.description || 'Live availability from the BDU Smart Store inventory.'}</p></div><button type="button" onClick={onClose} aria-label="Close item details" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button></div>
      <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 p-4"><div><p className="text-[10px] uppercase tracking-wide text-slate-500">Available quantity</p><p className="mt-1 text-2xl font-black text-slate-900">{entry.quantityOnHand} <span className="text-sm font-bold text-slate-500">{item.unit || 'units'}</span></p></div><StockBadge value={state} /></div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Item code', item.code || 'Not assigned'], ['Category', getCategory(entry)], ['Location', location || 'Not recorded'], ['Updated', dateLabel(entry.lastUpdated)]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-100 p-3"><dt className="text-[10px] text-slate-500">{label}</dt><dd className="mt-1 text-xs font-bold text-slate-800">{value}</dd></div>)}</dl>
      <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4" aria-label="Item location directions"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" /><div><h3 className="text-xs font-extrabold text-slate-900">Store location</h3><p className="mt-1 break-words text-[11px] text-slate-600">{hasSavedLocation ? location : 'No saved inventory location for this item'}</p></div></div><div className="flex shrink-0 flex-wrap gap-2"><button type="button" onClick={locateMe} disabled={locating || !hasSavedLocation} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"><Navigation className="h-3.5 w-3.5" />{locating ? 'Locating...' : position ? 'Update my location' : 'Use my GPS'}</button>{hasSavedLocation ? <a href={mapUrl.toString()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800"><MapPin className="h-3.5 w-3.5" />{position ? 'Get directions' : 'Search map'}</a> : <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200 px-3 py-2 text-[10px] font-bold text-slate-500"><MapPin className="h-3.5 w-3.5" />Map unavailable</span>}</div></div>{locationError && <p role="status" className="mt-3 rounded-lg bg-white px-3 py-2 text-[10px] leading-4 text-amber-800">{locationError}</p>}<p className="mt-2 text-[9px] text-slate-500">Your coordinates stay in this browser and are only used to build the map directions link.</p></section>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button><button type="button" disabled={!canRequest} onClick={() => onRequest(entry)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"><Plus className="h-4 w-4" />{canRequest ? 'Request this material' : 'Unavailable to request'}</button></div>
    </section>
  </div>;
}

export default function ItemsCatalogPage() {
  const navigate = useNavigate(); const { logout } = useAuth();
  const [profilePhoto] = useState(() => localStorage.getItem('bdu-profile-photo') || '');
  const [inventory, setInventory] = useState([]); const [query, setQuery] = useState(''); const [category, setCategory] = useState('All categories'); const [status, setStatus] = useState('All'); const [selected, setSelected] = useState(null); const [loading, setLoading] = useState(true); const [notice, setNotice] = useState(''); const [lastUpdated, setLastUpdated] = useState(null); const [page, setPage] = useState(1);
  const loadInventory = useCallback(async () => { setLoading(true); setNotice(''); try { const response = await inventoryService.getInventory({ sort: 'recent' }); const data = Array.isArray(response.data?.data) ? response.data.data : []; setInventory(data); setLastUpdated(new Date()); } catch (error) { setNotice(error.response?.data?.message || 'Unable to load the live item catalog.'); } finally { setLoading(false); } }, []);
  useEffect(() => {
    void loadInventory();
    const refreshInterval = window.setInterval(loadInventory, 60000);
    return () => window.clearInterval(refreshInterval);
  }, [loadInventory]);
  const categories = useMemo(() => [...new Set(inventory.map(getCategory))].sort(), [inventory]);
  const visible = useMemo(() => inventory.filter((entry) => { const item = entry.item || {}; const text = `${item.code || ''} ${item.name || ''} ${item.description || ''}`.toLowerCase(); const currentStatus = getState(entry); return text.includes(query.toLowerCase()) && (category === 'All categories' || getCategory(entry) === category) && (status === 'All' || currentStatus === status); }), [inventory, query, category, status]);
  const pageSize = 10; const pageCount = Math.max(1, Math.ceil(visible.length / pageSize)); const pageItems = visible.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [query, category, status]);
  useEffect(() => {
    const rows = document.querySelectorAll('main table:has(th:nth-child(6)) tbody tr');
    rows.forEach((row) => {
      const rowIndex = Array.from(rows).indexOf(row);
      const entry = pageItems[rowIndex];
      if (entry) row.style.setProperty('--catalog-item-image', `url("${getCatalogImage(entry)}")`);
    });
    const dialog = document.querySelector('section[role="dialog"]');
    if (dialog && selected) dialog.style.setProperty('--catalog-item-image', `url("${getCatalogImage(selected)}")`);
  }, [pageItems, selected]);
  const requestItem = (entry) => navigate('/requests/create', { state: { catalogItem: { id: entry.item?._id, name: getName(entry), unit: entry.item?.unit, available: entry.quantityOnHand } } });
  return <div className="flex min-h-screen bg-[#f6faf8] text-slate-800"><aside className="hidden w-56 shrink-0 flex-col bg-[#124a35] text-white md:flex"><div className="border-b border-white/15 px-4 py-5"><p className="text-sm font-extrabold">BDU Smart Store</p><p className="text-[10px] text-emerald-100">User workspace</p></div><nav className="flex-1 space-y-1 px-2 py-5">{navigation.map(([label, Icon, path]) => <button key={label} type="button" onClick={() => navigate(path)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${label === 'Items Catalog' ? 'bg-[#2ca653] text-white' : 'text-emerald-50 hover:bg-white/10'}`}><Icon className="h-4 w-4" />{label}</button>)}</nav><button type="button" onClick={() => { logout(); navigate('/login'); }} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold"><span>↪</span>Logout</button></aside><main className="min-w-0 flex-1"><header className="flex min-h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-700">User workspace</p><h1 className="text-xl font-extrabold text-[#164b37]">Items Catalog</h1><p className="text-[11px] text-slate-500">Check live availability before creating a material request.</p></div><div className="flex items-center gap-3"><span className="hidden text-[10px] text-slate-500 sm:inline">{lastUpdated ? `Synced ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Loading live data'}</span><button type="button" onClick={() => void loadInventory()} disabled={loading} aria-label="Refresh item catalog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button><div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-emerald-100">
            {profilePhoto ? <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" /> : <CircleUserRound className="h-5 w-5 text-emerald-700" />}
          </div></div></header><div className="mx-auto max-w-[1240px] space-y-5 p-5 lg:p-8"><section className="flex flex-col justify-between gap-4 rounded-2xl bg-[#164b37] p-6 text-white shadow-lg sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">Live stock intelligence</p><h2 className="mt-2 text-2xl font-black">Find the right material before you request it.</h2><p className="mt-2 text-sm text-emerald-50/80">Availability, locations, and replenishment signals are read directly from store inventory.</p></div><button type="button" onClick={() => navigate('/requests/create')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f6c453] px-4 py-3 text-xs font-extrabold text-[#26351b]"><Plus className="h-4 w-4" />Start a request</button></section><section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Catalog items', inventory.length, Package], ['Available', inventory.filter((entry) => getState(entry) === 'Available').length, CheckCircle2], ['Low stock', inventory.filter((entry) => getState(entry) === 'Low stock').length, TriangleAlert], ['Unavailable', inventory.filter((entry) => getState(entry) === 'Out of stock').length, XCircle]].map(([title, value, Icon]) => <article key={title} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><Icon className="mt-1 h-5 w-5 text-emerald-700" /><div><p className="text-[11px] font-bold text-slate-600">{title}</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p></div></article>)}</section>{notice && <div className="flex justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700"><span>{notice}</span><button type="button" onClick={() => void loadInventory()} className="underline">Try again</button></div>}<section className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4"><div><h2 className="text-sm font-extrabold text-slate-900">Material availability</h2><p className="mt-1 text-[11px] text-slate-500">{visible.length} of {inventory.length} items shown</p></div><div className="flex flex-wrap gap-2"><label className="relative"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search materials" className="w-48 rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-500" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option>All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option>All</option><option>Available</option><option>Low stock</option><option>Out of stock</option></select></div></div>{loading ? <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />)}</div> : visible.length === 0 ? <div className="p-12 text-center text-xs text-slate-500">No catalog items match your search.</div> : <><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Material</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Available quantity</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead><tbody>{pageItems.map((entry) => <tr key={entry._id} className="border-t border-slate-100 hover:bg-emerald-50/40"><td className="px-4 py-3"><p className="font-extrabold text-slate-800">{getName(entry)}</p><p className="mt-1 text-[10px] text-slate-500">{entry.item?.code || 'No item code'} · {entry.item?.materialType || 'consumable'}</p></td><td className="px-4 py-3 text-slate-600">{getCategory(entry)}</td><td className="px-4 py-3 font-bold text-slate-700">{entry.quantityOnHand} {entry.item?.unit || 'units'}</td><td className="px-4 py-3 text-slate-600">{entry.location || 'Main store'}</td><td className="px-4 py-3"><StockBadge value={getState(entry)} /></td><td className="px-4 py-3 text-right"><button type="button" onClick={() => setSelected(entry)} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 hover:border-emerald-300 hover:text-emerald-700">View item</button></td></tr>)}</tbody></table></div><Pagination page={page} pageCount={pageCount} total={visible.length} pageSize={pageSize} onPageChange={setPage} /></>}</section></div></main>{selected && <ItemDetails entry={selected} onClose={() => setSelected(null)} onRequest={requestItem} />}</div>;
}