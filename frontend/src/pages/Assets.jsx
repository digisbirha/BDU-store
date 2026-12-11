import { useEffect, useState } from 'react';
import { Archive, CheckCircle2, PackageCheck, RefreshCw, Search, Undo2, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import assetService from '../services/assetService';

const operationalRoles = ['admin', 'property_admin', 'storekeeper'];

export default function AssetsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [requestId, setRequestId] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const canOperate = operationalRoles.includes(user?.role);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const response = await assetService.list({ status: status || undefined, assetTag: search || undefined });
      setAssets(response.data.data || []);
      setMessage('');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load assets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    assetService.list({ status: status || undefined }).then((response) => {
      if (active) setAssets(response.data.data || []);
    }).catch((error) => {
      if (active) setMessage(error.response?.data?.message || 'Unable to load assets.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [status]);

  const assign = async (asset) => {
    if (!requestId.trim()) { setMessage('Enter the approved request ID before assigning an asset.'); return; }
    try {
      await assetService.assign({ assetId: asset._id, requestId: requestId.trim() });
      setRequestId('');
      setMessage(`${asset.assetTag} assigned successfully.`);
      await loadAssets();
    } catch (error) { setMessage(error.response?.data?.message || 'The asset could not be assigned.'); }
  };

  const returnAsset = () => navigate('/asset-returns');

  const repair = async (asset) => {
    try {
      await assetService.updateCondition(asset._id, { condition: 'good', reason: 'Maintenance completed' });
      setMessage(`${asset.assetTag} is available after maintenance.`);
      await loadAssets();
    } catch (error) { setMessage(error.response?.data?.message || 'The asset condition could not be updated.'); }
  };

  const retire = async (asset) => {
    if (!window.confirm(`Retire ${asset.assetTag}? Historical records will be preserved.`)) return;
    try {
      await assetService.retire(asset._id, { reason: 'Retired by authorized operator' });
      setMessage(`${asset.assetTag} was retired.`);
      await loadAssets();
    } catch (error) { setMessage(error.response?.data?.message || 'The asset could not be retired.'); }
  };


  return <main className="min-h-screen bg-slate-50 p-5 text-slate-800 lg:p-8"><div className="mx-auto max-w-7xl space-y-5"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">BDU property records</p><h1 className="mt-1 text-2xl font-black text-slate-950">Asset lifecycle</h1><p className="mt-1 text-sm text-slate-500">{user?.role === 'head' ? `${user.department} assets` : user?.role === 'requester' ? 'Assets assigned to you' : 'Available and assigned non-consumable assets'}</p></div><button type="button" onClick={() => void loadAssets()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><RefreshCw className="h-4 w-4" />Refresh</button></header>{message && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">{message}</div>}<section className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4"><label className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void loadAssets(); }} placeholder="Search asset tag" className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-500" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option value="">All statuses</option><option value="available">Available</option><option value="assigned">Assigned</option><option value="under_maintenance">Maintenance</option><option value="retired">Retired</option></select><button type="button" onClick={() => void loadAssets()} className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white">Search</button></section>{canOperate && <section className="rounded-xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-center gap-2"><PackageCheck className="h-5 w-5 text-blue-700" /><div><h2 className="text-sm font-extrabold text-blue-950">Assign an approved asset request</h2><p className="text-xs text-blue-800">Select an available asset below and provide its approved request ID.</p></div></div><input value={requestId} onChange={(event) => setRequestId(event.target.value)} placeholder="Approved request ID" className="mt-3 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs outline-none" /></section>}<section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{['Asset', 'Item', 'Serial', 'Department', 'Status', 'Condition', 'Assigned to', 'Actions'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-500">Loading assets...</td></tr> : assets.length === 0 ? <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-500">No assets found.</td></tr> : assets.map((asset) => <tr key={asset._id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-bold text-slate-900">{asset.assetTag}</td><td className="px-4 py-3">{asset.item?.name || '-'}</td><td className="px-4 py-3">{asset.serialNumber || '-'}</td><td className="px-4 py-3">{asset.department || 'Main Store'}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 font-semibold">{asset.status}</span></td><td className="px-4 py-3">{asset.condition}</td><td className="px-4 py-3">{asset.assignedTo?.name || 'Unassigned'}</td><td className="px-4 py-3"><div className="flex gap-2">{canOperate && asset.status === 'available' && <button type="button" title="Assign asset" onClick={() => void assign(asset)} className="rounded-md bg-emerald-700 p-2 text-white"><CheckCircle2 className="h-4 w-4" /></button>}{canOperate && asset.status === 'assigned' && <button type="button" title="Return asset" onClick={() => void returnAsset(asset)} className="rounded-md border border-blue-200 p-2 text-blue-700"><Undo2 className="h-4 w-4" /></button>}{canOperate && asset.status === 'under_maintenance' && <button type="button" title="Mark repaired" onClick={() => void repair(asset)} className="rounded-md border border-amber-200 p-2 text-amber-700"><Wrench className="h-4 w-4" /></button>}{canOperate && ['available', 'under_maintenance'].includes(asset.status) && <button type="button" title="Retire asset" onClick={() => void retire(asset)} className="rounded-md border border-rose-200 p-2 text-rose-700"><Archive className="h-4 w-4" /></button>}</div></td></tr>)}</tbody></table></div></section></div></main>;
}
