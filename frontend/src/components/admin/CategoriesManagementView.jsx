import MasterDataManagementView from './MasterDataManagementView';
import {
  Boxes,
  CheckCircle,
  EllipsisVertical,
  FolderPlus,
  Package,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";

const categories = [
  ["Office Supplies", "Everyday office and administrative materials", 324, 42, "Active", "blue"],
  ["Stationery", "Writing, filing, and paper products", 286, 38, "Active", "purple"],
  ["Computer Supplies", "Technology accessories and consumables", 198, 24, "Active", "emerald"],
  ["Furniture", "Office desks, chairs, and fixtures", 142, 16, "Active", "amber"],
  ["Laboratory Equipment", "Academic and research equipment", 126, 12, "Active", "cyan"],
  ["Cleaning Materials", "Facilities and maintenance supplies", 96, 9, "Active", "rose"],
];

const colors = {
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-purple-50 text-purple-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  cyan: "bg-cyan-50 text-cyan-600",
  rose: "bg-rose-50 text-rose-600",
};

function Metric({ label, value, caption, Icon, tone, background }) {
  return <div className="flex min-h-[104px] items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm"><div><p className={`text-xs font-bold ${tone}`}>{label}</p><strong className="mt-1 block text-2xl text-slate-900">{value}</strong><p className="mt-1 text-[10px] text-slate-500">{caption}</p></div><span className={`rounded-xl p-3.5 ${background}`}><Icon className={`h-7 w-7 ${tone}`} /></span></div>;
}

export default function CategoriesManagementView() {
  return <MasterDataManagementView kind="categories" />;
  /*
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const filteredCategories = useMemo(() => categories.filter(([name, description]) => `${name} ${description}`.toLowerCase().includes(search.toLowerCase())), [search]);

  return <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] px-6 py-6 xl:px-8"><div className="mx-auto w-full max-w-[1480px] space-y-5">
    <div className="flex items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500"><span>Dashboard</span><span>›</span><span className="text-blue-700">Categories</span></div><h1 className="text-2xl font-extrabold text-slate-900">Smart Categories</h1><p className="mt-1 text-sm text-slate-500">Organize store items into clear categories for smarter inventory management.</p></div><button type="button" onClick={() => setSelectedCategory(["New Category", "Create a smart inventory category", 0, 0, "Active", "blue"])} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" /> Add Category</button></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Total Categories" value="18" caption="Item categories" Icon={Boxes} tone="text-blue-600" background="bg-blue-50" /><Metric label="Active Categories" value="16" caption="89% of all categories" Icon={CheckCircle} tone="text-emerald-600" background="bg-emerald-50" /><Metric label="Items Organized" value="1,256" caption="Assigned to categories" Icon={Package} tone="text-purple-600" background="bg-purple-50" /><Metric label="Empty Categories" value="2" caption="Need item assignment" Icon={FolderPlus} tone="text-amber-600" background="bg-amber-50" /></section>
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-end justify-between gap-3"><label className="w-full max-w-sm"><span className="mb-1 block text-[10px] font-bold text-slate-600">Search categories</span><span className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by category name..." className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></span></label><button type="button" className="flex h-10 items-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-bold text-slate-600"><Tag className="h-4 w-4 text-blue-600" /> All Categories</button></div></section>
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><Boxes className="h-5 w-5 text-blue-600" /> Categories List</h2><span className="text-xs text-slate-500">Smart inventory grouping</span></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50 text-[10px] font-bold text-slate-700"><tr><th className="px-5 py-3">#</th><th className="px-5 py-3">Category Name</th><th className="px-5 py-3">Description</th><th className="px-5 py-3">Items</th><th className="px-5 py-3">Subcategories</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredCategories.map(([name, description, itemCount, subcategories, status, color], index) => <tr key={name} className="hover:bg-blue-50/30"><td className="px-5 py-4 font-semibold text-slate-600">{index + 1}</td><td className="px-5 py-4"><span className={`mr-3 inline-flex rounded-lg p-2 ${colors[color]}`}><Boxes className="h-4 w-4" /></span><span className="font-bold text-slate-800">{name}</span></td><td className="px-5 py-4 text-slate-600">{description}</td><td className="px-5 py-4 font-bold text-slate-700">{itemCount}</td><td className="px-5 py-4 text-slate-600">{subcategories}</td><td className="px-5 py-4"><span className="rounded-md bg-emerald-100 px-3 py-1.5 text-[10px] font-bold text-emerald-700">{status}</span></td><td className="px-5 py-4"><div className="flex gap-2"><button type="button" aria-label={`Edit ${name}`} onClick={() => setSelectedCategory([name, description, itemCount, subcategories, status, color])} className="rounded-md border border-blue-200 p-1.5 text-blue-600 hover:bg-blue-50"><Pencil className="h-4 w-4" /></button><button type="button" aria-label={`Delete ${name}`} className="rounded-md border border-red-200 p-1.5 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button><button type="button" aria-label={`More actions for ${name}`} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"><EllipsisVertical className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-600"><span>Showing 1 to {filteredCategories.length} of 18 entries</span><div className="flex items-center gap-1"><button type="button" className="rounded border px-2 py-1">‹</button><button type="button" className="rounded bg-blue-600 px-2.5 py-1 font-bold text-white">1</button><button type="button" className="rounded border px-2 py-1">›</button></div></div></section>
    <section className="rounded-lg border border-blue-100 bg-blue-50/50 p-5"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><Tag className="h-5 w-5 text-blue-600" /> Smart Category Insights</h2><div className="mt-3 grid gap-3 md:grid-cols-3"><div className="rounded-lg bg-white p-4"><p className="text-xs font-bold text-slate-800">Most stocked category</p><p className="mt-1 text-sm font-bold text-blue-600">Office Supplies</p><p className="mt-1 text-[10px] text-slate-500">324 items organized for quick discovery</p></div><div className="rounded-lg bg-white p-4"><p className="text-xs font-bold text-slate-800">Needs attention</p><p className="mt-1 text-sm font-bold text-amber-600">2 empty categories</p><p className="mt-1 text-[10px] text-slate-500">Assign items to keep reporting accurate</p></div><div className="rounded-lg bg-white p-4"><p className="text-xs font-bold text-slate-800">Organization health</p><p className="mt-1 text-sm font-bold text-emerald-600">94% organized</p><p className="mt-1 text-[10px] text-slate-500">Smart categorization is working well</p></div></div></section>
  </div>{selectedCategory && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/20 p-4"><div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">{selectedCategory[0]}</h2><button type="button" onClick={() => setSelectedCategory(null)} aria-label="Close dialog"><X className="h-5 w-5 text-slate-500" /></button></div><p className="mt-2 text-sm text-slate-500">{selectedCategory[1]}</p><p className="mt-4 text-xs font-semibold text-slate-600">Items in category: {selectedCategory[2]}</p><button type="button" onClick={() => setSelectedCategory(null)} className="mt-6 w-full rounded-md bg-blue-600 py-2 text-xs font-bold text-white">Close</button></div></div>}</div>;
  */
}
