/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MapPin, Navigation, Package, Plus, Search, TriangleAlert, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import inventoryService from '../../services/inventoryService';
import { getCatalogImageUrl } from '../../utils/catalogImage';
import Pagination from '../../components/requester/Pagination';
import RequesterSidebar from '../../components/layout/RequesterSidebar';
import RequesterWorkspaceHeader from '../../components/layout/RequesterWorkspaceHeader';
import { REQUESTER_NAV_ROUTES } from '../../components/layout/requesterNavigation';

const stateStyles = { Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200', 'Low stock': 'bg-amber-50 text-amber-700 ring-amber-200', 'Out of stock': 'bg-rose-50 text-rose-700 ring-rose-200' };
const getState = (entry) => entry.quantityOnHand <= 0 ? 'Out of stock' : entry.quantityOnHand <= entry.reorderLevel ? 'Low stock' : 'Available';
const getCategory = (entry) => entry.item?.category?.name || entry.item?.category || 'Uncategorized';
const getName = (entry) => entry.item?.name || 'Unnamed material';
const getMaterialTypeLabel = (entry) => {
  if (entry.item?.materialType === 'non_consumable') return 'Fixed asset';
  if (entry.item?.materialType === 'consumable') return 'Consumable';
  return 'Type unavailable';
};
const dateLabel = (value) => value ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : 'Not available';
const catalogPhotoAttributions = {
  'LAB-WB-ERASER': {
    title: 'Whiteboard marker and eraser',
    creator: 'Zv0486~commonswiki',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Whiteboard_marker_and_eraser.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  },
  'IT-PRINTER-TONER': {
    title: 'Kyocera TK-550 toner cartridges',
    creator: 'Raimond Spekking',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kyocera_FS-C5200DN_-_Toner_cartridges_TK-550_in_black,_yellow,_cyan,_and_magenta-3573.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  },
  'IT-PRINTER-INK': {
    title: 'Daiso ink cartridge',
    creator: 'Mr.ちゅらさん',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Daiso_Ink_Cartridge.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  },
  'IT-HDMI': {
    title: 'HDMI-to-DVI adapter cable',
    creator: 'Smial',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Adapter_cable_hdmi_dvi-d_IMGP1647_smial_wp.jpg',
    license: 'Free Art License',
    licenseUrl: 'http://artlibre.org/licence/lal/en',
  },
  'FAC-BRAKE-FLUID': {
    title: 'Bardahl DOT 3 brake fluid',
    creator: 'Just a Man',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:L%C3%ADquido_para_frenos_Bardahl_DOT_3,_1000cc.jpg',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
  },
};
const getCatalogImage = (entry) => getCatalogImageUrl(entry.item);

function CatalogImage({ entry, className, onClick }) {
  const imageUrl = getCatalogImage(entry);
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) return null;

  const image = <img src={imageUrl} alt={getName(entry)} className={className} loading="lazy" onError={() => setFailed(true)} />;
  const attribution = catalogPhotoAttributions[entry.item?.code?.toUpperCase()];

  return (
    <figure className={onClick ? '' : 'mt-4'}>
      {onClick ? (
        <button type="button" onClick={onClick} aria-label={`View ${getName(entry)} photo and details`} title="View item details" className="block h-48 w-full overflow-hidden bg-slate-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500">
          {image}
        </button>
      ) : image}
      {attribution && (
        <figcaption className="px-3 py-1.5 text-[9px] leading-4 text-slate-500">
          Photo: <a href={attribution.sourceUrl} target="_blank" rel="noreferrer" className="underline">{attribution.title}</a>
          {' · '}{attribution.creator}{' · '}
          <a href={attribution.licenseUrl} target="_blank" rel="noreferrer" className="underline">{attribution.license}</a>
        </figcaption>
      )}
    </figure>
  );
}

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="item-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Catalog item details</p>
            <h2 id="item-detail-title" className="mt-1 text-xl font-extrabold text-slate-900">{getName(entry)}</h2>
            <p className="mt-1 text-xs text-slate-500">{item.description || 'Live availability from the BDU Smart Store inventory.'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close item details" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <CatalogImage entry={entry} className="h-40 w-full rounded-xl object-cover" />
        <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 p-4">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Available quantity</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{entry.quantityOnHand} <span className="text-sm font-bold text-slate-500">{item.unit || 'units'}</span></p>
          </div>
          <StockBadge value={state} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Item code', item.code || 'Not assigned'],
            ['Type', getMaterialTypeLabel(entry)],
            ['Category', getCategory(entry)],
            ['Location', location || 'Not recorded'],
            ['Updated', dateLabel(entry.lastUpdated)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-100 p-3">
              <dt className="text-[10px] text-slate-500">{label}</dt>
              <dd className="mt-1 text-xs font-bold text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>
        <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4" aria-label="Item location directions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-900">Store location</h3>
                <p className="mt-1 break-words text-[11px] text-slate-600">{hasSavedLocation ? location : 'No saved inventory location for this item'}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button type="button" onClick={locateMe} disabled={locating || !hasSavedLocation} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50">
                <Navigation className="h-3.5 w-3.5" />{locating ? 'Locating...' : position ? 'Update my location' : 'Use my GPS'}
              </button>
              {hasSavedLocation ? (
                <a href={mapUrl.toString()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800">
                  <MapPin className="h-3.5 w-3.5" />{position ? 'Get directions' : 'Search map'}
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200 px-3 py-2 text-[10px] font-bold text-slate-500"><MapPin className="h-3.5 w-3.5" />Map unavailable</span>
              )}
            </div>
          </div>
          {locationError && <p role="status" className="mt-3 rounded-lg bg-white px-3 py-2 text-[10px] leading-4 text-amber-800">{locationError}</p>}
          <p className="mt-2 text-[9px] text-slate-500">Your coordinates stay in this browser and are only used to build the map directions link.</p>
        </section>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>
          <button type="button" disabled={!canRequest} onClick={() => onRequest(entry)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300">
            <Plus className="h-4 w-4" />{canRequest ? 'Request this material' : 'Unavailable to request'}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function ItemsCatalogPage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [inventory, setInventory] = useState([]); const [query, setQuery] = useState(''); const [category, setCategory] = useState('All categories'); const [status, setStatus] = useState('All'); const [materialType, setMaterialType] = useState('all'); const [selected, setSelected] = useState(null); const [loading, setLoading] = useState(true); const [notice, setNotice] = useState(''); const [page, setPage] = useState(1);
  const loadInventory = useCallback(async () => {
    setLoading(true);
    setNotice('');
    try {
      const params = { includeCatalog: true, limit: 100, sort: 'name' };
      const firstPage = await inventoryService.getInventory(params);
      const firstData = Array.isArray(firstPage.data?.data) ? firstPage.data.data : [];
      const pageCount = Math.max(Number(firstPage.data?.pagination?.pages) || 1, 1);
      const remainingPages = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, index) =>
          inventoryService.getInventory({ ...params, page: index + 2 }),
        ),
      );
      setInventory([
        ...firstData,
        ...remainingPages.flatMap((response) =>
          Array.isArray(response.data?.data) ? response.data.data : [],
        ),
      ]);
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to load the live item catalog.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void loadInventory();
    const refreshInterval = window.setInterval(loadInventory, 60000);
    return () => window.clearInterval(refreshInterval);
  }, [loadInventory]);
  const categories = useMemo(() => [...new Set(inventory.map(getCategory))].sort(), [inventory]);
  const visible = useMemo(() => inventory.filter((entry) => { const item = entry.item || {}; const text = `${item.code || ''} ${item.name || ''} ${item.description || ''}`.toLowerCase(); const currentStatus = getState(entry); return text.includes(query.toLowerCase()) && (category === 'All categories' || getCategory(entry) === category) && (status === 'All' || currentStatus === status) && (materialType === 'all' || item.materialType === materialType); }), [inventory, query, category, status, materialType]);
  const pageSize = 10; const pageCount = Math.max(1, Math.ceil(visible.length / pageSize)); const pageItems = visible.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [query, category, status, materialType]);
  const requestItem = (entry) => navigate('/requests/create', { state: { catalogItem: { id: entry.item?._id, name: getName(entry), unit: entry.item?.unit, materialType: entry.item?.materialType, available: entry.quantityOnHand } } });
  const selectNav = (label) => {
    if (REQUESTER_NAV_ROUTES[label]) navigate(REQUESTER_NAV_ROUTES[label]);
  };
  return (
    <div className="flex min-h-screen bg-[#f6faf8] text-slate-800">
      <RequesterSidebar activeLabel="Items Catalog" onNavigate={selectNav} collapsed={sidebarCollapsed} />
      <main className="min-w-0 flex-1">
        <RequesterWorkspaceHeader
          title="Items Catalog"
          activeLabel="Items Catalog"
          description="Check live availability before creating a material request."
          onNavigate={selectNav}
          onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)}
          onRefresh={() => void loadInventory()}
          isRefreshing={loading}
        />
        <div className="mx-auto max-w-[1240px] space-y-5 p-5 lg:p-8">
          <section className="flex flex-col justify-between gap-4 rounded-2xl bg-[#164b37] p-6 text-white shadow-lg sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">Live stock intelligence</p>
              <h2 className="mt-2 text-2xl font-black">Find the right material before you request it.</h2>
              <p className="mt-2 text-sm text-emerald-50/80">Availability, locations, and replenishment signals are read directly from store inventory.</p>
            </div>
            <button type="button" onClick={() => navigate('/requests/create')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f6c453] px-4 py-3 text-xs font-extrabold text-[#26351b]"><Plus className="h-4 w-4" />Start a request</button>
          </section>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Catalog items', inventory.length, Package],
              ['Available', inventory.filter((entry) => getState(entry) === 'Available').length, CheckCircle2],
              ['Low stock', inventory.filter((entry) => getState(entry) === 'Low stock').length, TriangleAlert],
              ['Unavailable', inventory.filter((entry) => getState(entry) === 'Out of stock').length, XCircle],
            ].map(([title, value, Icon]) => (
              <article key={title} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <Icon className="mt-1 h-5 w-5 text-emerald-700" />
                <div><p className="text-[11px] font-bold text-slate-600">{title}</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p></div>
              </article>
            ))}
          </section>
          {notice && (
            <div className="flex justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              <span>{notice}</span><button type="button" onClick={() => void loadInventory()} className="underline">Try again</button>
            </div>
          )}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
              <div><h2 className="text-sm font-extrabold text-slate-900">Material availability</h2><p className="mt-1 text-[11px] text-slate-500">{visible.length} of {inventory.length} items shown</p></div>
              <div className="flex flex-wrap gap-2">
                <label className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search materials" className="w-48 rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-500" />
                </label>
                <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category" className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
                  <option>All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}
                </select>
                <select value={materialType} onChange={(event) => setMaterialType(event.target.value)} aria-label="Filter by item type" className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
                  <option value="all">All item types</option><option value="consumable">Consumable</option><option value="non_consumable">Fixed asset</option>
                </select>
                <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by stock status" className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
                  <option>All</option><option>Available</option><option>Low stock</option><option>Out of stock</option>
                </select>
              </div>
            </div>
            {loading ? (
              <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />)}</div>
            ) : visible.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-500">No catalog items match your search.</div>
            ) : (
              <>
                <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {pageItems.map((entry) => {
                    const canRequest = getState(entry) !== 'Out of stock' && Boolean(entry.item?._id);
                    return (
                      <article key={entry._id} className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md">
                        <CatalogImage entry={entry} onClick={() => setSelected(entry)} className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />
                        <div className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-extrabold leading-5 text-slate-900">
                                <button type="button" onClick={() => setSelected(entry)} className="text-left hover:text-emerald-700 focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-emerald-500">{getName(entry)}</button>
                              </h3>
                              <p className="mt-1 truncate text-[10px] text-slate-500">{entry.item?.code || 'No item code'}</p>
                            </div>
                            <StockBadge value={getState(entry)} />
                          </div>
                          <div className="flex flex-wrap gap-2 text-[10px]">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800">{getMaterialTypeLabel(entry)}</span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">{getCategory(entry)}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                            <div>
                              <p className="text-[10px] text-slate-500">Available</p>
                              <p className="mt-1 text-xs font-extrabold text-slate-800">{entry.quantityOnHand} {entry.item?.unit || 'units'}</p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] text-slate-500">Location</p>
                              <p className="mt-1 truncate text-xs font-semibold text-slate-700" title={entry.location || 'Main store'}>{entry.location || 'Main store'}</p>
                            </div>
                          </div>
                          <div className="flex gap-2 border-t border-slate-100 pt-3">
                            <button type="button" onClick={() => setSelected(entry)} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 hover:border-emerald-300 hover:text-emerald-700">View details</button>
                            <button type="button" onClick={() => requestItem(entry)} disabled={!canRequest} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300">
                              <Plus className="h-3.5 w-3.5" />Request
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <Pagination page={page} pageCount={pageCount} total={visible.length} pageSize={pageSize} onPageChange={setPage} />
              </>
            )}
          </section>
        </div>
      </main>
      {selected && <ItemDetails entry={selected} onClose={() => setSelected(null)} onRequest={requestItem} />}
    </div>
  );
}