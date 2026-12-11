import { useEffect, useState } from "react";
import { CalendarDays, Check, Save } from "lucide-react";
import bduLogo from "../../assets/logo.png";
import settingsService from "../../services/settingsService";

const initialStore = {
  name: "BDU Main Store",
  code: "STO-001",
  type: "Main Store",
  status: "Active",
  address: "Bahir Dar University, Near Main Gate\nBahir Dar, Amhara Region, Ethiopia",
  description: "This is the main central store of Bahir Dar University. It handles all university supplies and inventory.",
  establishedDate: "2023-03-15",
  warehouse: "Central Warehouse (WH-001)",
};

function Field({ label, value, onChange, required = false }) {
  return <label className="block text-[11px] font-bold text-slate-700">{label}{required && <span className="text-red-500"> *</span>}<input value={value} onChange={onChange} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>;
}

function SelectField({ label, value, onChange, options, required = false }) {
  return <label className="block text-[11px] font-bold text-slate-700">{label}{required && <span className="text-red-500"> *</span>}<select value={value} onChange={onChange} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}

export default function StoreSettingsView() {
  const [store, setStore] = useState(initialStore);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { settingsService.get('store').then(({ data }) => setStore((current) => ({ ...current, ...data.data }))).catch(() => setError('Unable to load saved store settings.')); }, []);
  const update = (key) => (event) => { setSaved(false); setStore((current) => ({ ...current, [key]: event.target.value })); };
  const saveStore = async (event) => { event.preventDefault(); try { await settingsService.update('store', { name: store.name, location: store.address || store.location, type: store.type, status: store.status }); setSaved(true); setError(''); } catch { setError('Store settings could not be saved.'); } };

  return <form onSubmit={saveStore} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-base font-extrabold text-slate-800">Store Information</h2><p className="mt-1 text-xs text-slate-500">Update your store basic information and details.</p></div>{saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />Saved to server</span>}{error && <span className="text-xs font-bold text-rose-600">{error}</span>}</div>
    <div className="grid gap-x-7 gap-y-5 lg:grid-cols-2">
      <Field label="Store Name" required value={store.name} onChange={update("name")} /><Field label="Store Code" required value={store.code} onChange={update("code")} />
      <SelectField label="Store Type" required value={store.type} onChange={update("type")} options={["Main Store", "Department Store", "Satellite Store"]} /><SelectField label="Store Status" required value={store.status} onChange={update("status")} options={["Active", "Inactive", "Under Maintenance"]} />
      <label className="block text-[11px] font-bold text-slate-700">Store Address<span className="text-red-500"> *</span><textarea value={store.address} onChange={update("address")} rows="3" className="mt-1.5 block w-full resize-y rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
      <div><span className="block text-[11px] font-bold text-slate-700">Store Logo</span><div className="mt-1.5 flex h-[82px] items-center gap-4 rounded-md border border-slate-200 px-3"><div className="flex h-14 w-14 items-center justify-center rounded-md bg-slate-50 p-1"><img src={bduLogo} alt="BDU Smart Store logo" className="h-full w-full object-contain" /></div><div><button type="button" className="text-xs font-bold text-slate-700 hover:text-blue-600">Click to change logo</button><small className="mt-1 block text-[10px] text-slate-500">PNG, JPG or SVG (Max. 2MB)</small></div></div></div>
      <label className="block text-[11px] font-bold text-slate-700 lg:col-span-2">Store Description<textarea value={store.description} onChange={update("description")} rows="3" maxLength="500" className="mt-1.5 block w-full resize-y rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><small className="mt-1 block text-right text-[10px] font-normal text-slate-400">{store.description.length}/500</small></label>
      <label className="block text-[11px] font-bold text-slate-700">Established Date<span className="relative mt-1.5 block"><CalendarDays className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" /><input type="date" value={store.establishedDate} onChange={update("establishedDate")} className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></span></label>
      <SelectField label="Default Warehouse" value={store.warehouse} onChange={update("warehouse")} options={["Central Warehouse (WH-001)", "North Warehouse (WH-002)", "South Warehouse (WH-003)"]} />
    </div>
    <div className="mt-7 flex justify-end gap-3 border-t border-slate-100 pt-5"><button type="button" onClick={() => { setStore(initialStore); setSaved(false); }} className="rounded-md border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"><Save className="h-4 w-4" />Save Changes</button></div>
  </form>;
}