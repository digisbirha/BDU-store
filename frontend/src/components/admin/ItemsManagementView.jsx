import MasterDataManagementView from './MasterDataManagementView';
import {
  CheckCircle,
  ChevronDown,
  Download,
  EllipsisVertical,
  FileUp,
  Filter,
  Package,
  Pencil,
  Plus,
  Search,
  Tag,
  TriangleAlert,
  XCircle,
} from "lucide-react";

const items = [
  ["A4 Paper (ream)", "Standard 80gsm", "ITM-0001", "Office Supplies", "Pcs", "120.00", "150.00", 45, "In Stock", "Active"],
  ["Blue Pen (pcs)", "Ballpoint Blue Ink", "ITM-0002", "Stationery", "Pcs", "4.00", "6.00", 120, "In Stock", "Active"],
  ["Toner Cartridge", "HP 83A Black", "ITM-0003", "Computer Supplies", "Pcs", "1,250.00", "1,600.00", 8, "Low Stock", "Active"],
  ["Stapler Pin (box)", "24/6 Pins", "ITM-0004", "Stationery", "Box", "15.00", "20.00", 5, "Low Stock", "Active"],
  ["File Folder (pcs)", "Plastic, Blue", "ITM-0005", "Office Supplies", "Pcs", "30.00", "40.00", 0, "Out of Stock", "Inactive"],
  ["Office Desk", "Medium Size", "ITM-0006", "Furniture", "Pcs", "2,500.00", "3,200.00", 3, "Low Stock", "Active"],
  ["Whiteboard Marker", "Black", "ITM-0007", "Stationery", "Pcs", "12.00", "18.00", 30, "In Stock", "Active"],
  ["Printing Paper A3", "80gsm", "ITM-0008", "Office Supplies", "Ream", "250.00", "320.00", 10, "Low Stock", "Active"],
];

const statusStyles = {
  "In Stock": "bg-emerald-100 text-emerald-700",
  "Low Stock": "bg-amber-100 text-amber-700",
  "Out of Stock": "bg-red-100 text-red-700",
};

function SelectFilter({ label, value, onChange, options }) {
  return (
    <label className="min-w-[130px] flex-1">
      <span className="mb-1 block text-[10px] font-bold text-slate-600">{label}</span>
      <span className="relative block">
        <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 pr-8 text-xs text-slate-600 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </span>
    </label>
  );
}

export default function ItemsManagementView() {
  return <MasterDataManagementView kind="items" />;
  /*
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [brand, setBrand] = useState("All Brands");
  const [status, setStatus] = useState("All Status");
  const [stockStatus, setStockStatus] = useState("All Stock Status");
  const [selectedItem, setSelectedItem] = useState(null);
  const filteredItems = useMemo(() => items.filter((item) => {
    const matchesSearch = item.join(" ").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All Categories" || item[3] === category;
    const matchesStatus = status === "All Status" || item[9] === status;
    const matchesStock = stockStatus === "All Stock Status" || item[8] === stockStatus;
    return matchesSearch && matchesCategory && matchesStatus && matchesStock && (brand === "All Brands" || brand === "All Brands");
  }), [brand, category, search, status, stockStatus]);

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] px-6 py-6 xl:px-8">
      <div className="mx-auto w-full max-w-[1480px] space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500"><span>Dashboard</span><span>›</span><span className="text-blue-700">Items Management</span></div>
            <h1 className="text-2xl font-extrabold text-slate-900">Items Management</h1>
            <p className="mt-1 text-sm text-slate-500">Manage all store items, track stock and update item information.</p>
          </div>
          <button type="button" onClick={() => setSelectedItem(["New Item"])} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" /> Add Item</button>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[["Total Items", "1,256", "All items in system", Package, "text-blue-600", "bg-blue-50"], ["Active Items", "1,102", "87.7% of total items", CheckCircle, "text-emerald-600", "bg-emerald-50"], ["Low Stock Items", "23", "Need attention", TriangleAlert, "text-amber-600", "bg-amber-50"], ["Out of Stock Items", "12", "Currently unavailable", XCircle, "text-red-600", "bg-red-50"], ["Total Categories", "18", "Item categories", Tag, "text-purple-600", "bg-purple-50"]].map(([label, value, caption, Icon, tone, background]) => <div key={label} className="flex min-h-[104px] items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm"><div><p className={`text-xs font-bold ${tone}`}>{label}</p><strong className="mt-1 block text-2xl text-slate-900">{value}</strong><p className="mt-1 text-[10px] text-slate-500">{caption}</p></div><span className={`rounded-xl p-3.5 ${background}`}><Icon className={`h-7 w-7 ${tone}`} /></span></div>)}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[190px] flex-[1.3]"><span className="mb-1 block text-[10px] font-bold text-transparent">Search</span><span className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, SKU or barcode..." className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></span></label>
            <SelectFilter label="Category" value={category} onChange={setCategory} options={["All Categories", "Office Supplies", "Stationery", "Computer Supplies", "Furniture"]} />
            <SelectFilter label="Brand" value={brand} onChange={setBrand} options={["All Brands", "HP", "BDU Standard"]} />
            <SelectFilter label="Status" value={status} onChange={setStatus} options={["All Status", "Active", "Inactive"]} />
            <SelectFilter label="Stock Status" value={stockStatus} onChange={setStockStatus} options={["All Stock Status", "In Stock", "Low Stock", "Out of Stock"]} />
            <button type="button" className="flex h-10 items-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:border-blue-400"><Filter className="h-4 w-4 text-blue-600" /> Filter</button>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-extrabold text-slate-800">Items List</h2><div className="flex gap-2"><button type="button" className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"><Download className="h-4 w-4" /> Export</button><button type="button" className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"><FileUp className="h-4 w-4" /> Import</button></div></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[1180px] text-left text-[11px]"><thead className="bg-slate-50 text-[10px] font-bold text-slate-700"><tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Item Details</th><th className="px-4 py-3">SKU</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Unit</th><th className="px-4 py-3">Purchase Price</th><th className="px-4 py-3">Selling Price</th><th className="px-4 py-3">Current Stock</th><th className="px-4 py-3">Stock Status</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredItems.map((item, index) => <tr key={item[2]} className="hover:bg-blue-50/30"><td className="px-4 py-3.5 font-semibold text-slate-600">{index + 1}</td><td className="px-4 py-3.5"><p className="font-bold text-slate-800">{item[0]}</p><p className="text-[10px] text-slate-500">{item[1]}</p></td><td className="px-4 py-3.5 font-semibold text-slate-600">{item[2]}</td><td className="px-4 py-3.5">{item[3]}</td><td className="px-4 py-3.5">{item[4]}</td><td className="px-4 py-3.5">{item[5]}</td><td className="px-4 py-3.5">{item[6]}</td><td className={`px-4 py-3.5 font-bold ${item[7] === 0 ? "text-red-600" : "text-slate-700"}`}>{item[7]}</td><td className="px-4 py-3.5"><span className={`rounded-md px-2 py-1 text-[10px] font-bold ${statusStyles[item[8]]}`}>{item[8]}</span></td><td className="px-4 py-3.5"><span className={`rounded-md px-2 py-1 text-[10px] font-bold ${item[9] === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{item[9]}</span></td><td className="px-4 py-3.5"><div className="flex gap-2"><button type="button" aria-label={`Edit ${item[0]}`} onClick={() => setSelectedItem(item)} className="rounded-md border border-blue-200 p-1.5 text-blue-600 hover:bg-blue-50"><Pencil className="h-4 w-4" /></button><button type="button" aria-label={`More actions for ${item[0]}`} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"><EllipsisVertical className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-600"><span>Showing 1 to {filteredItems.length} of 1,256 entries</span><div className="flex items-center gap-1"><button type="button" className="rounded border px-2 py-1">«</button><button type="button" className="rounded border px-2 py-1">‹</button><button type="button" className="rounded bg-blue-600 px-2.5 py-1 font-bold text-white">1</button>{[2, 3, 4, 5].map((page) => <button type="button" key={page} className="rounded border px-2.5 py-1">{page}</button>)}<button type="button" className="rounded border px-2 py-1">›</button><button type="button" className="rounded border px-2 py-1">»</button><select className="ml-3 rounded border px-2 py-1 text-xs"><option>10 / page</option><option>25 / page</option></select></div></div>
        </section>
      </div>
      {selectedItem && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/20 p-4"><div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">{selectedItem[0]}</h2><button type="button" onClick={() => setSelectedItem(null)} aria-label="Close dialog"><XCircle className="h-5 w-5 text-slate-500" /></button></div><p className="mt-2 text-sm text-slate-500">Item details and management actions are ready for this item.</p><button type="button" onClick={() => setSelectedItem(null)} className="mt-6 w-full rounded-md bg-blue-600 py-2 text-xs font-bold text-white">Close</button></div></div>}
    </div>
  );
  */
}
