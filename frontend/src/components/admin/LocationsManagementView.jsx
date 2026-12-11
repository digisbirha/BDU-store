import MasterDataManagementView from './MasterDataManagementView';
import {
  Building2,
  ChevronDown,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
  Store,
  Trash2,
  Warehouse,
  X,
} from "lucide-react";

const locations = [
  ["LOC-001", "Main Store (Addis Ababa)", "Store", "Addis Ababa", "Bole Road, Near BDU Main Gate", "Active"],
  ["LOC-002", "Science Faculty Store", "Store", "Addis Ababa", "Science Faculty Building", "Active"],
  ["WH-001", "Central Warehouse", "Warehouse", "Addis Ababa", "Kaliti Sub City, Warehousing Area", "Active"],
  ["LOC-003", "Engineering Store", "Store", "Bahir Dar", "Bahir Dar University Campus", "Active"],
  ["WH-002", "North Regional Warehouse", "Warehouse", "Mekelle", "Ayder Sub City, Industrial Zone", "Active"],
  ["LOC-004", "Medical Store", "Store", "Addis Ababa", "Medical Faculty Building", "Inactive"],
  ["LOC-005", "ICT Store", "Store", "Hawassa", "Main Campus, ICT Center", "Active"],
  ["WH-003", "South Regional Warehouse", "Warehouse", "Hawassa", "Hawassa Industrial Park", "Active"],
  ["LOC-006", "Library Store", "Store", "Addis Ababa", "Library Building", "Active"],
  ["LOC-007", "Agriculture Store", "Store", "Mekelle", "College of Agriculture", "Active"],
  ["LOC-008", "Sports Store", "Store", "Addis Ababa", "Sports Center Building", "Inactive"],
  ["WH-004", "Backup Warehouse", "Warehouse", "Addis Ababa", "Nifas Silk Lafto, Storage Zone", "Active"],
];

function Metric({ label, value, caption, Icon, tone, background }) {
  return <div className="flex min-h-[104px] items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm"><div><p className={`text-xs font-bold ${tone}`}>{label}</p><strong className="mt-1 block text-2xl text-slate-900">{value}</strong><p className="mt-1 text-[10px] text-slate-500">{caption}</p></div><span className={`rounded-xl p-3.5 ${background}`}><Icon className={`h-7 w-7 ${tone}`} /></span></div>;
}

function SelectFilter({ value, onChange, options }) {
  return <span className="relative block min-w-[170px] flex-1"><select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 pr-8 text-xs text-slate-600 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{options.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /></span>;
}

export default function LocationsManagementView() {
  return <MasterDataManagementView kind="locations" />;
  /*
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All Location Types");
  const [status, setStatus] = useState("All Status");
  const [selectedLocation, setSelectedLocation] = useState(null);
  const filteredLocations = useMemo(() => locations.filter((location) => `${location[0]} ${location[1]} ${location[3]} ${location[4]}`.toLowerCase().includes(search.toLowerCase()) && (type === "All Location Types" || location[2] === type) && (status === "All Status" || location[5] === status)), [search, status, type]);

  return <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] px-6 py-6 xl:px-8"><div className="mx-auto w-full max-w-[1480px] space-y-5">
    <div className="flex items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500"><span>Dashboard</span><span>›</span><span className="text-blue-700">Locations</span></div><h1 className="text-2xl font-extrabold text-slate-900">Smart Locations</h1><p className="mt-1 text-sm text-slate-500">Manage all store locations and warehouses.</p></div><button type="button" onClick={() => setSelectedLocation(["New Location", "Store", "Add location details"])} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" /> Add Location</button></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Total Locations" value="12" caption="All locations" Icon={MapPin} tone="text-blue-600" background="bg-blue-50" /><Metric label="Active Locations" value="10" caption="Currently active" Icon={Building2} tone="text-emerald-600" background="bg-emerald-50" /><Metric label="Warehouses" value="4" caption="Warehouse locations" Icon={Warehouse} tone="text-amber-600" background="bg-amber-50" /><Metric label="Store Outlets" value="8" caption="Store locations" Icon={Store} tone="text-purple-600" background="bg-purple-50" /></section>
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-end gap-3"><label className="min-w-[250px] flex-[1.4]"><span className="mb-1 block text-[10px] font-bold text-slate-600">Search locations</span><span className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search locations by name, code or city..." className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></span></label><SelectFilter value={type} onChange={setType} options={["All Location Types", "Store", "Warehouse"]} /><SelectFilter value={status} onChange={setStatus} options={["All Status", "Active", "Inactive"]} /><button type="button" className="flex h-10 items-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-bold text-slate-600"><MapPin className="h-4 w-4 text-blue-600" /> Filter</button></div></section>
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><MapPin className="h-5 w-5 text-blue-600" /> Locations List</h2><span className="text-xs text-slate-500">Smart location coverage</span></div><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-[11px]"><thead className="bg-slate-50 text-[10px] font-bold text-slate-700"><tr><th className="px-5 py-3">#</th><th className="px-5 py-3">Location Code</th><th className="px-5 py-3">Location Name</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">City / Region</th><th className="px-5 py-3">Address</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredLocations.map((location, index) => <tr key={location[0]} className="hover:bg-blue-50/30"><td className="px-5 py-3.5 font-semibold text-slate-600">{index + 1}</td><td className="px-5 py-3.5 font-bold text-slate-700">{location[0]}</td><td className="px-5 py-3.5 font-semibold text-slate-800">{location[1]}</td><td className="px-5 py-3.5"><span className={`rounded-md px-2 py-1 text-[10px] font-bold ${location[2] === "Warehouse" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>{location[2]}</span></td><td className="px-5 py-3.5">{location[3]}</td><td className="px-5 py-3.5 text-slate-600">{location[4]}</td><td className="px-5 py-3.5"><span className={`rounded-md px-2 py-1 text-[10px] font-bold ${location[5] === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{location[5]}</span></td><td className="px-5 py-3.5"><div className="flex gap-2"><button type="button" aria-label={`Edit ${location[1]}`} onClick={() => setSelectedLocation(location)} className="rounded-md border border-blue-200 p-1.5 text-blue-600 hover:bg-blue-50"><Pencil className="h-4 w-4" /></button><button type="button" aria-label={`View ${location[1]}`} onClick={() => setSelectedLocation(location)} className="rounded-md border border-indigo-200 p-1.5 text-indigo-600 hover:bg-indigo-50"><Eye className="h-4 w-4" /></button><button type="button" aria-label={`Delete ${location[1]}`} className="rounded-md border border-red-200 p-1.5 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-600"><span>Showing 1 to {filteredLocations.length} of 12 entries</span><div className="flex items-center gap-1"><button type="button" className="rounded border px-2 py-1">«</button><button type="button" className="rounded border px-2 py-1">‹</button><button type="button" className="rounded bg-blue-600 px-2.5 py-1 font-bold text-white">1</button><button type="button" className="rounded border px-2 py-1">›</button><button type="button" className="rounded border px-2 py-1">»</button><select className="ml-3 rounded border px-2 py-1 text-xs"><option>10 / page</option><option>25 / page</option></select></div></div></section>
    <section className="rounded-lg border border-blue-100 bg-blue-50/50 p-5"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><MapPin className="h-5 w-5 text-blue-600" /> Smart Location Insights</h2><div className="mt-3 grid gap-3 md:grid-cols-3"><div className="rounded-lg bg-white p-4"><p className="text-xs font-bold text-slate-800">Largest coverage</p><p className="mt-1 text-sm font-bold text-blue-600">Addis Ababa</p><p className="mt-1 text-[10px] text-slate-500">8 locations serving the main campus</p></div><div className="rounded-lg bg-white p-4"><p className="text-xs font-bold text-slate-800">Warehouse network</p><p className="mt-1 text-sm font-bold text-amber-600">4 warehouses</p><p className="mt-1 text-[10px] text-slate-500">Regional stock is distributed intelligently</p></div><div className="rounded-lg bg-white p-4"><p className="text-xs font-bold text-slate-800">Location health</p><p className="mt-1 text-sm font-bold text-emerald-600">83% active</p><p className="mt-1 text-[10px] text-slate-500">10 locations are currently available</p></div></div></section>
  </div>{selectedLocation && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/20 p-4"><div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">{selectedLocation[1]}</h2><button type="button" onClick={() => setSelectedLocation(null)} aria-label="Close dialog"><X className="h-5 w-5 text-slate-500" /></button></div><p className="mt-2 text-sm text-slate-500">{selectedLocation[2]} location details and management actions.</p><button type="button" onClick={() => setSelectedLocation(null)} className="mt-6 w-full rounded-md bg-blue-600 py-2 text-xs font-bold text-white">Close</button></div></div>}</div>;
  */
}
