/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, ClipboardCheck, RefreshCw, RotateCcw, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import assetService from '../services/assetService';

const conditions = [['new', 'New'], ['good', 'Good'], ['fair', 'Fair'], ['damaged', 'Damaged'], ['critical', 'Critical']];
const statusLabels = {
  pending_storekeeper_verification: 'Awaiting store receipt',
  pending_clerk_verification: 'Awaiting Clerk verification',
  processing: 'Finalizing',
  completed: 'Returned',
  rejected: 'Rejected',
};

export default function AssetReturnsPage({ embedded = false }) {
  const { user } = useAuth();
  const isRequester = user?.role === 'requester';
  const [assets, setAssets] = useState([]);
  const [returns, setReturns] = useState([]);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [reason, setReason] = useState('');
  const [inspection, setInspection] = useState({});
  const [notes, setNotes] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [returnsResponse, assetsResponse] = await Promise.all([
        assetService.listReturns(),
        isRequester ? assetService.list({ status: 'assigned' }) : Promise.resolve({ data: { data: [] } }),
      ]);
      setReturns(returnsResponse.data?.data || []);
      setAssets((assetsResponse.data?.data || []).filter((asset) => !asset.returnPending));
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Unable to load fixed-asset returns.');
    } finally {
      setLoading(false);
    }
  }, [isRequester]);

  useEffect(() => { void load(); }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    if (!selectedAssetId || reason.trim().length < 5) {
      setError('Select an assigned asset and provide a return reason of at least 5 characters.');
      return;
    }
    setBusyId('submit');
    setError('');
    setNotice('');
    try {
      const response = await assetService.requestReturn(selectedAssetId, { reason: reason.trim() });
      setNotice(`${response.data.data.assetTag} return submitted. The asset stays assigned until Clerk verification.`);
      setSelectedAssetId('');
      setReason('');
      await load();
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to request this asset return.');
    } finally { setBusyId(''); }
  };

  const decide = async (record, action, approved) => {
    const comments = notes[record._id]?.trim() || '';
    if (comments.length < 5) {
      setError(approved ? 'Add Storekeeper handover notes of at least 5 characters.' : 'Add a rejection reason of at least 5 characters.');
      return;
    }
    setBusyId(record._id);
    setError('');
    setNotice('');
    try {
      if (action === 'receive') {
        await assetService.receiveReturn(record._id, { approved, condition: inspection[record._id] || 'good', comments });
      } else {
        await assetService.verifyReturn(record._id, { approved, comments });
      }
      setNotice(approved ? action === 'receive' ? `${record.assetTag} received and sent to the Clerk for verification.` : `${record.assetTag} return verified and finalized.` : `${record.assetTag} return rejected. Its assignment remains unchanged.`);
      setNotes((current) => ({ ...current, [record._id]: '' }));
      await load();
    } catch (decisionError) {
      setError(decisionError.response?.data?.message || 'The return decision could not be saved.');
    } finally { setBusyId(''); }
  };

  const visibleReturns = returns.filter((record) => `${record.assetTag} ${record.item?.name || ''} ${record.requester?.name || ''} ${record.department || ''}`.toLowerCase().includes(search.toLowerCase()));
  const summary = {
    awaitingStore: returns.filter((record) => record.status === 'pending_storekeeper_verification').length,
    awaitingClerk: returns.filter((record) => record.status === 'pending_clerk_verification').length,
    completed: returns.filter((record) => record.status === 'completed').length,
  };
  const wrapperClass = embedded ? 'space-y-3 p-3 lg:p-4' : 'min-h-screen space-y-5 bg-slate-50 p-5 text-slate-800 lg:p-8';

  return <main className={wrapperClass}>
    {!embedded && <header className="mx-auto flex max-w-6xl items-center justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Asset lifecycle</p><h1 className="mt-1 text-xl font-extrabold text-slate-900">Fixed-asset returns</h1><p className="mt-1 text-xs text-slate-500">A Clerk verifies every Storekeeper inspection before the asset status changes.</p></div><Link to="/dashboard" className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-bold"><ArrowLeft className="h-4 w-4" />Dashboard</Link></header>}
    <div className={embedded ? 'space-y-3' : 'mx-auto max-w-6xl space-y-4'}>
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</p>}
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}
      <section className="rounded-lg border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Verified handover</p><h2 className="mt-1 text-sm font-extrabold text-slate-900">Requester → Storekeeper → Clerk</h2><p className="mt-1 text-[10px] text-slate-500">The asset remains assigned and unavailable until final verification.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh</button></div><ol className="mt-4 grid gap-2 sm:grid-cols-3"><li className="rounded-md border border-blue-200 bg-blue-50 p-3"><b className="block text-[10px] text-blue-900">1. Requester</b><span className="mt-1 block text-[9px] text-slate-600">Select the issued asset and provide a handover reason.</span></li><li className="rounded-md border border-amber-200 bg-amber-50 p-3"><b className="block text-[10px] text-amber-900">2. Storekeeper</b><span className="mt-1 block text-[9px] text-slate-600">Physically receive it, inspect condition, and record notes.</span></li><li className="rounded-md border border-emerald-200 bg-emerald-50 p-3"><b className="block text-[10px] text-emerald-900">3. Clerk</b><span className="mt-1 block text-[9px] text-slate-600">Verify the handover; only then is status finalized.</span></li></ol></section>
      {isRequester && <section className="rounded-lg border border-slate-200 bg-white p-4"><div className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-blue-700" /><h2 className="text-sm font-bold text-slate-900">Request an asset return</h2></div><form onSubmit={submit} className="mt-3 grid gap-3 md:grid-cols-[1fr_1.3fr_auto] md:items-end"><label className="text-[10px] font-bold text-slate-700">Assigned asset<select required value={selectedAssetId} onChange={(event) => setSelectedAssetId(event.target.value)} className="mt-1 block h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal"><option value="">Select asset tag</option>{assets.map((asset) => <option key={asset._id} value={asset._id}>{asset.assetTag} · {asset.item?.name || 'Asset'} · SN {asset.serialNumber || 'not recorded'}</option>)}</select></label><label className="text-[10px] font-bold text-slate-700">Handover reason<textarea required minLength={5} maxLength={1000} rows="2" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain why this asset is being returned" className="mt-1 block w-full resize-y rounded-md border border-slate-200 p-2 text-xs font-normal" /></label><button type="submit" disabled={busyId === 'submit' || !selectedAssetId} className="h-10 rounded-md bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50">{busyId === 'submit' ? 'Submitting...' : 'Request return'}</button></form>{!loading && assets.length === 0 && <p className="mt-3 rounded-md bg-slate-50 p-3 text-xs text-slate-600">No assigned assets are eligible. Assets already in a return review are held until the workflow is resolved.</p>}</section>}
      <section className="grid grid-cols-3 gap-2"><article className="rounded-md border border-amber-200 bg-white p-3"><p className="text-[9px] font-bold uppercase text-amber-800">Awaiting Storekeeper</p><p className="mt-1 text-xl font-extrabold">{summary.awaitingStore}</p></article><article className="rounded-md border border-blue-200 bg-white p-3"><p className="text-[9px] font-bold uppercase text-blue-800">Awaiting Clerk</p><p className="mt-1 text-xl font-extrabold">{summary.awaitingClerk}</p></article><article className="rounded-md border border-emerald-200 bg-white p-3"><p className="text-[9px] font-bold uppercase text-emerald-800">Completed</p><p className="mt-1 text-xl font-extrabold">{summary.completed}</p></article></section>
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-3"><div className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-blue-700" /><h2 className="text-sm font-bold">{isRequester ? 'My fixed-asset returns' : user?.role === 'storekeeper' ? 'Returns awaiting Storekeeper receipt' : 'Returns awaiting Clerk verification'}</h2></div><label className="relative"><span className="sr-only">Search fixed asset returns</span><Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tag, asset, or requester" className="h-8 w-56 rounded-md border border-slate-200 pl-8 pr-2 text-[10px]" /></label></header>{loading ? <p className="p-8 text-center text-xs text-slate-500">Loading fixed-asset returns...</p> : visibleReturns.length === 0 ? <div className="p-8 text-center"><RotateCcw className="mx-auto h-6 w-6 text-slate-300" /><p className="mt-2 text-xs font-semibold text-slate-700">No matching fixed-asset returns</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{['Asset', 'Requester', 'Reason', 'Status', 'Inspection', 'Workflow action'].map((heading) => <th key={heading} className="px-3 py-3 text-[10px] font-bold">{heading}</th>)}</tr></thead><tbody>{visibleReturns.map((record) => <tr key={record._id} className="border-t border-slate-100 align-top"><td className="px-3 py-3 font-bold">{record.assetTag}<span className="mt-1 block text-[10px] font-normal text-slate-500">{record.item?.name || 'Asset'} · SN {record.asset?.serialNumber || 'not recorded'}</span></td><td className="px-3 py-3">{record.requester?.name || 'Requester'}<span className="mt-1 block text-[10px] text-slate-500">{record.department || '-'}</span></td><td className="max-w-56 px-3 py-3 text-[10px] text-slate-700">{record.reason}</td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${record.status === 'completed' ? 'bg-emerald-50 text-emerald-800' : record.status === 'rejected' ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-900'}`}>{statusLabels[record.status] || record.status}</span></td><td className="px-3 py-3 text-[10px] text-slate-600">{record.inspectedCondition ? `${record.inspectedCondition}: ${record.storekeeperComments}` : 'Not inspected'}{record.verificationTrail?.map((entry, index) => <p key={`${entry.action}-${entry.actedAt}-${index}`} className="mt-1">{entry.action} · {entry.actor?.name || entry.role}{entry.comments ? `: ${entry.comments}` : ''}</p>)}</td><td className="min-w-64 px-3 py-3">{user?.role === 'storekeeper' && record.status === 'pending_storekeeper_verification' ? <div className="space-y-2"><select aria-label={`Condition for ${record.assetTag}`} value={inspection[record._id] || 'good'} onChange={(event) => setInspection((current) => ({ ...current, [record._id]: event.target.value }))} className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px]">{conditions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><textarea aria-label={`Storekeeper handover notes for ${record.assetTag}`} value={notes[record._id] || ''} onChange={(event) => setNotes((current) => ({ ...current, [record._id]: event.target.value }))} minLength={5} maxLength={1000} rows="2" placeholder="Required physical receipt and condition notes" className="w-full rounded-md border border-slate-200 p-2 text-[10px]" /><div className="flex gap-2"><button type="button" disabled={busyId === record._id} onClick={() => void decide(record, 'receive', true)} className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1.5 text-[10px] font-bold text-white disabled:opacity-50"><Check className="h-3 w-3" />Receive</button><button type="button" disabled={busyId === record._id} onClick={() => void decide(record, 'receive', false)} className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1.5 text-[10px] font-bold text-rose-700 disabled:opacity-50"><X className="h-3 w-3" />Reject</button></div></div> : user?.role === 'clerk' && record.status === 'pending_clerk_verification' ? <div className="space-y-2"><textarea aria-label={`Clerk verification note for ${record.assetTag}`} value={notes[record._id] || ''} onChange={(event) => setNotes((current) => ({ ...current, [record._id]: event.target.value }))} maxLength={1000} rows="2" placeholder="Verification note; required to reject" className="w-full rounded-md border border-slate-200 p-2 text-[10px]" /><div className="flex gap-2"><button type="button" disabled={busyId === record._id} onClick={() => void decide(record, 'verify', true)} className="inline-flex items-center gap-1 rounded bg-blue-700 px-2 py-1.5 text-[10px] font-bold text-white disabled:opacity-50"><Check className="h-3 w-3" />Verify</button><button type="button" disabled={busyId === record._id} onClick={() => void decide(record, 'verify', false)} className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1.5 text-[10px] font-bold text-rose-700 disabled:opacity-50"><X className="h-3 w-3" />Reject</button></div></div> : <span className="text-slate-400">No action available</span>}</td></tr>)}</tbody></table></div>}</section>
    </div>
  </main>;
}
