import { useEffect, useState } from "react";
import { Check, Info, RefreshCw, Save } from "lucide-react";
import settingsService from '../../services/settingsService';

const initialInventory = {
  unit: "Piece (pcs)",
  valuation: "FIFO (First In, First Out)",
  negativeStock: false,
  withoutStock: true,
  reorderCalculation: "Manual",
  reorderQuantity: "10",
  automaticUpdate: true,
  locations: "All Locations",
  expiryAlert: "30",
  adjustmentApproval: true,
  codeGeneration: "Auto Generate",
  codePrefix: "ITM-",
};

function SelectField({ label, value, onChange, options }) {
  return <label className="block text-[11px] font-bold text-slate-700">{label}<select value={value} onChange={onChange} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}

function NumberField({ label, value, onChange, helper }) {
  return <label className="block text-[11px] font-bold text-slate-700">{label}<input type="number" value={value} onChange={onChange} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />{helper && <small className="mt-1 block text-[10px] font-normal text-slate-500">{helper}</small>}</label>;
}

function ToggleField({ label, description, value, onChange }) {
  return <div><div className="flex items-center justify-between gap-3"><span className="flex items-center gap-1 text-[11px] font-bold text-slate-700">{label}<Info className="h-3 w-3 text-slate-400" /></span><button type="button" aria-pressed={value} aria-label={`Toggle ${label}`} onClick={onChange} className={`relative h-5 w-10 rounded-full ${value ? "bg-blue-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${value ? "left-5" : "left-0.5"}`} /></button></div><small className="mt-1 block text-[10px] font-normal text-slate-500">{description}</small></div>;
}

export default function InventorySettingsView() {
  const [inventory, setInventory] = useState(initialInventory);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { settingsService.get('inventory').then(({ data }) => setInventory((current) => ({ ...current, reorderQuantity: data.data.reorderQuantity, lowStockThreshold: data.data.reorderLevel, negativeStock: data.data.negativeStock, withoutStock: data.data.withoutStock, automaticUpdate: data.data.automaticUpdate, adjustmentApproval: data.data.adjustmentApproval }))).catch(() => setError('Unable to load saved inventory settings.')); }, []);
  const update = (key) => (event) => { setSaved(false); setInventory((current) => ({ ...current, [key]: event.target.value })); };
  const toggle = (key) => () => { setSaved(false); setInventory((current) => ({ ...current, [key]: !current[key] })); };

  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7"><div className="mb-5 flex items-end justify-between gap-3"><div><h2 className="text-base font-extrabold text-slate-800">Inventory General</h2><p className="mt-1 text-xs text-slate-500">Set general inventory preferences for your store.</p></div>{saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />Saved</span>}{error && <span className="text-xs font-bold text-rose-600">{error}</span>}</div><div className="grid gap-x-7 gap-y-5 lg:grid-cols-2">
    <SelectField label="Default Unit of Measure" value={inventory.unit} onChange={update("unit")} options={["Piece (pcs)", "Box (box)", "Kilogram (kg)", "Liter (L)"]} /><SelectField label="Inventory Valuation Method" value={inventory.valuation} onChange={update("valuation")} options={["FIFO (First In, First Out)", "LIFO (Last In, First Out)", "Weighted Average"]} />
    <ToggleField label="Allow Negative Stock" description="Allow stock quantity to go below zero." value={inventory.negativeStock} onChange={toggle("negativeStock")} /><ToggleField label="Allow Item Without Stock" description="Allow issuing items even if out of stock." value={inventory.withoutStock} onChange={toggle("withoutStock")} />
    <SelectField label="Default Reorder Level Calculation" value={inventory.reorderCalculation} onChange={update("reorderCalculation")} options={["Manual", "Average Usage", "Lead Time Based"]} /><NumberField label="Default Reorder Quantity" value={inventory.reorderQuantity} onChange={update("reorderQuantity")} helper="Default quantity to reorder when stock is low." />
    <ToggleField label="Automatic Stock Update" description="Automatically update stock on transactions." value={inventory.automaticUpdate} onChange={toggle("automaticUpdate")} /><SelectField label="Default Stock Locations" value={inventory.locations} onChange={update("locations")} options={["All Locations", "Central Warehouse", "Main Store"]} />
    <NumberField label="Expire Soon Alert (Days Before Expiry)" value={inventory.expiryAlert} onChange={update("expiryAlert")} helper="Get alert before items expire." /><ToggleField label="Stock Adjustment Approval Required" description="Require approval for stock adjustment." value={inventory.adjustmentApproval} onChange={toggle("adjustmentApproval")} />
    <SelectField label="Item Code Generation" value={inventory.codeGeneration} onChange={update("codeGeneration")} options={["Auto Generate", "Manual Entry"]} /><label className="block text-[11px] font-bold text-slate-700">Default Item Code Prefix<input value={inventory.codePrefix} onChange={update("codePrefix")} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><small className="mt-1 block text-[10px] font-normal text-slate-500">Prefix for auto generated item codes.</small></label>
  </div><div className="mt-7 flex justify-end gap-3 border-t border-slate-100 pt-5"><button type="button" onClick={() => { setInventory(initialInventory); setSaved(false); }} className="flex items-center gap-2 rounded-md border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><RefreshCw className="h-3.5 w-3.5" />Reset to Default</button><button type="button" onClick={async () => { try { await settingsService.update('inventory', { reorderLevel: inventory.lowStockThreshold || inventory.reorderLevel, reorderQuantity: inventory.reorderQuantity, negativeStock: inventory.negativeStock, withoutStock: inventory.withoutStock, automaticUpdate: inventory.automaticUpdate, adjustmentApproval: inventory.adjustmentApproval }); setSaved(true); setError(''); } catch { setError('Inventory settings could not be saved.'); } }} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"><Save className="h-4 w-4" />Save Changes</button></div></div>;
}