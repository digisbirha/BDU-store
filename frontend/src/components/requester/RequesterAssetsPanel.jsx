import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Laptop, RefreshCw, X } from 'lucide-react';
import assetService from '../../services/assetService';

export default function RequesterAssetsPanel() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [receiptAsset, setReceiptAsset] = useState(null);
  const [signature, setSignature] = useState('');
  const [amount, setAmount] = useState('');

  const loadAssets = async () => {
    setLoading(true);
    try {
      const response = await assetService.list();
      setAssets(response.data.data || []);
      setNotice('');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to load your assigned assets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    assetService.list().then((response) => {
      if (active) setAssets(response.data.data || []);
    }).catch((error) => {
      if (active) setNotice(error.response?.data?.message || 'Unable to load your assigned assets.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const reportLost = async (asset) => {
    const reason = window.prompt(`Why is ${asset.assetTag} being reported lost?`);
    if (!reason?.trim()) return;
    try {
      await assetService.reportLost(asset._id, { reason: reason.trim() });
      setNotice(`${asset.assetTag} was reported lost. The accountability case is now open.`);
      await loadAssets();
    } catch (error) {
      setNotice(error.response?.data?.message || 'The asset loss report could not be submitted.');
    }
  };

  const acknowledgeReceipt = async (event) => {
    event.preventDefault();
    try {
      await assetService.acknowledgeReceipt(receiptAsset._id, { signature, amount });
      setReceiptAsset(null);
      setSignature('');
      setAmount('');
      setNotice('Receipt acknowledged. The asset record was updated automatically.');
      await loadAssets();
    } catch (error) {
      setNotice(error.response?.data?.message || 'Receipt acknowledgment could not be saved.');
    }
  };

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Property assigned to you</p><h2 className="mt-1 text-sm font-extrabold text-slate-900">My Assets</h2></div><button type="button" onClick={() => void loadAssets()} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Refresh my assets"><RefreshCw className="h-4 w-4" /></button></div>{notice && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-800">{notice}</p>}{loading ? <div className="mt-4 h-16 animate-pulse rounded-xl bg-slate-100" /> : assets.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500"><Laptop className="mx-auto mb-2 h-5 w-5 text-slate-400" />No assets are currently assigned to you.</div> : <div className="mt-4 grid gap-3 sm:grid-cols-2">{assets.map((asset) => <article key={asset._id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-extrabold text-slate-900">{asset.item?.name || 'Asset'}</p><p className="mt-1 text-[11px] font-semibold text-blue-700">{asset.assetTag}</p><p className="mt-1 text-[11px] text-slate-500">Serial: {asset.serialNumber || 'Not recorded'}</p></div><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">{asset.status}</span></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600"><span>Condition: <b>{asset.condition}</b></span>{asset.status === 'assigned' && <div className="flex gap-2">{!asset.receivedAt && <button type="button" onClick={() => { setReceiptAsset(asset); setSignature(''); setAmount(''); }} className="inline-flex items-center gap-1 rounded-md border border-blue-200 px-2 py-1 font-bold text-blue-700 hover:bg-blue-50"><Check className="h-3 w-3" />Sign receipt</button>}<button type="button" onClick={() => void reportLost(asset)} className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 font-bold text-rose-700 hover:bg-rose-50"><AlertTriangle className="h-3 w-3" />Report lost</button></div>}</div>{asset.receivedAt && <p className="mt-2 text-[10px] font-semibold text-emerald-700">Receipt signed by {asset.receivedSignature} | Amount: {asset.receivedAmount}</p>}</article>)}</div>}{receiptAsset && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><form onSubmit={acknowledgeReceipt} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between"><div><h3 className="text-lg font-black text-slate-900">Confirm asset receipt</h3><p className="mt-1 text-xs text-slate-500">Sign for {receiptAsset.item?.name || receiptAsset.assetTag} and declare the amount/value.</p></div><button type="button" onClick={() => setReceiptAsset(null)} aria-label="Close receipt form"><X className="h-5 w-5 text-slate-500" /></button></div><label className="mt-5 block text-xs font-bold text-slate-700">Requester signature<input required value={signature} onChange={(event) => setSignature(event.target.value)} placeholder="Type your full name as signature" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><label className="mt-4 block text-xs font-bold text-slate-700">Declared amount<input required min="0" step="0.01" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><button type="submit" className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"><Check className="h-4 w-4" />Confirm and sign</button></form></div>}</section>;
}
