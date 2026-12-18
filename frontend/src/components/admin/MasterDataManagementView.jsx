import { useCallback, useEffect, useState } from "react";
import { Edit3, MapPin, Package, Plus, RefreshCw, Search, Trash2, Upload, X } from "lucide-react";
import masterDataService from "../../services/masterDataService";
import { getCatalogImageUrl } from "../../utils/catalogImage";
import BulkItemUploadDialog from "./BulkItemUploadDialog";

const config = {
  items: {
    title: "Items Management",
    label: "item",
    fields: [
      ["name", "Name"],
      ["code", "Code"],
      ["unit", "Unit"],
      ["description", "Description"],
    ],
    columns: ["name", "code", "category", "unit", "materialType", "status"],
  },
  categories: {
    title: "Categories",
    label: "category",
    fields: [
      ["name", "Name"],
      ["description", "Description"],
    ],
    columns: ["name", "description", "status"],
  },
  locations: {
    title: "Locations",
    label: "location",
    fields: [
      ["code", "Code"],
      ["name", "Name"],
      ["city", "City"],
      ["address", "Address"],
    ],
    columns: ["code", "name", "type", "city", "gps", "status"],
  },
};
const empty = {
  name: "",
  code: "",
  unit: "",
  description: "",
  imageUrl: "",
  unitCost: "",
  category: "",
  materialType: "consumable",
  type: "Store",
  city: "",
  address: "",
};
const singular = {
  items: "Item",
  categories: "Category",
  locations: "Location",
};
const errorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;

function ItemThumbnail({ item }) {
  const [failed, setFailed] = useState(false);
  const imageUrl = getCatalogImageUrl(item);

  if (!imageUrl || failed) {
    return (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
        <Package className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={item.name || "Catalog item"}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
    />
  );
}

export default function MasterDataManagementView({ kind, onNavigate }) {
  const settings = config[kind];
  const [records, setRecords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "", type: "" });
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState("");
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const pageSize = 10;

  const load = useCallback(async () => {
    setBusy(true);
    setNotice("");
    try {
      const responses = await Promise.all([
        masterDataService[kind]({ ...filters, page, limit: pageSize }),
        ...(kind === "items"
          ? [masterDataService.categories({ status: "active", limit: 100 })]
          : []),
      ]);
      const response = responses[0];
      setRecords(response.data.data || []);
      setTotalRecords(
        response.data.pagination?.total ?? response.data.data?.length ?? 0,
      );
      if (kind === "items") setCategories(responses[1].data.data || []);
    } catch (error) {
      setNotice(errorMessage(error, `Unable to load ${settings.label}s.`));
    } finally {
      setBusy(false);
    }
  }, [filters, kind, page, settings.label]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 200);
    return () => window.clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    queueMicrotask(() => setPage(1));
  }, [kind, filters.search, filters.status, filters.type]);
  const openAdd = () => {
    setForm({ ...empty });
    setModal("add");
    setNotice("");
    setSuccess("");
  };
  const openEdit = (record) => {
    setForm({
      ...empty,
      ...record,
      category: record.category?._id || record.category || "",
    });
    setModal(record);
    setNotice("");
    setSuccess("");
  };
  const updateForm = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setSuccess("");
    try {
      const payload = { ...form };
      if (
        kind === "items" &&
        (!payload.category || !payload.name || !payload.code || !payload.unit)
      )
        throw new Error("Name, code, category, and unit are required.");
      if (kind === "categories" && !payload.name.trim())
        throw new Error("Category name is required.");
      if (
        kind === "locations" &&
        (!payload.code || !payload.name || !payload.city)
      )
        throw new Error("Code, name, and city are required.");
      if (modal === "add")
        await masterDataService[`create${singular[kind]}`](payload);
      else
        await masterDataService[`update${singular[kind]}`](modal._id, payload);
      await load();
      setModal(null);
      setSuccess(
        `${settings.label[0].toUpperCase()}${settings.label.slice(1)} saved successfully.`,
      );
    } catch (error) {
      setNotice(
        errorMessage(
          error,
          error.message || `Unable to save ${settings.label}.`,
        ),
      );
    } finally {
      setBusy(false);
    }
  };
  const toggle = async (record) => {
    setBusy(true);
    setNotice("");
    setSuccess("");
    try {
      if (kind === "locations")
        await masterDataService.updateLocationStatus(
          record._id,
          !record.isActive,
        );
      else
        await masterDataService[`update${singular[kind]}`](record._id, {
          ...record,
          category: record.category?._id || record.category,
          isActive: !record.isActive,
        });
      await load();
      setSuccess(
        `${settings.label[0].toUpperCase()}${settings.label.slice(1)} status updated.`,
      );
    } catch (error) {
      setNotice(
        errorMessage(error, `Unable to update ${settings.label} status.`),
      );
    } finally {
      setBusy(false);
    }
  };
  const remove = async (record) => {
    setBusy(true);
    setNotice("");
    setSuccess("");
    try {
      await masterDataService[`delete${singular[kind]}`](record._id);
      await load();
      setSuccess(
        `${settings.label[0].toUpperCase()}${settings.label.slice(1)} deleted.`,
      );
    } catch (error) {
      setNotice(errorMessage(error, `Unable to delete ${settings.label}.`));
    } finally {
      setBusy(false);
    }
  };
  const valueFor = (record, column) =>
    column === "category"
      ? record.category?.name || "Unassigned"
      : column === "materialType"
        ? record.materialType.replace("_", " ")
        : column === "status"
          ? record.isActive
            ? "Active"
            : "Inactive"
          : record[column] || "Not set";
  const mapUrlFor = (record) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([record.address, record.city].filter(Boolean).join(", "))}`;
  const pageCount = Math.max(1, Math.ceil(totalRecords / pageSize));
  const pageStart = totalRecords ? (page - 1) * pageSize + 1 : 0;
  const pageEnd = Math.min(page * pageSize, totalRecords);
  const handleBulkImported = async (createdCount) => {
    setSuccess(createdCount
      ? `${createdCount} item${createdCount === 1 ? "" : "s"} created successfully.`
      : "Import completed. No items were created; review the row results.");
    await load();
  };

  return (
    <div className="min-h-full space-y-5 bg-[linear-gradient(135deg,#f7fbff_0%,#eef7ff_55%,#f7faf9_100%)] p-6 lg:p-10">
      {kind === "items" && bulkUploadOpen && (
        <BulkItemUploadDialog
          categories={categories}
          onClose={() => setBulkUploadOpen(false)}
          onImported={handleBulkImported}
          onNavigate={onNavigate}
        />
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Master Data
          </p>
          <h1 className="mt-2 text-3xl font-black text-slate-950">
            {settings.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Validated records stored in MongoDB.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {kind === "items" && (
            <button
              type="button"
              onClick={() => { setBulkUploadOpen(true); setNotice(""); setSuccess(""); }}
              className="flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              Bulk upload
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            Add {settings.label}
          </button>
        </div>
      </div>
      {notice && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
        >
          {notice}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
        >
          {success}
        </div>
      )}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.search}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  search: event.target.value,
                }))
              }
              placeholder={`Search ${settings.label}s...`}
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm"
            />
          </div>
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value,
              }))
            }
            className="rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          {kind === "locations" && (
            <select
              value={filters.type}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  type: event.target.value,
                }))
              }
              className="rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="">All types</option>
              <option>Store</option>
              <option>Warehouse</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => void load()}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-3 text-xs font-bold text-blue-700"
          >
            <RefreshCw className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            Refresh
          </button>
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className={`w-full ${kind === "items" ? "min-w-[960px]" : "min-w-[760px]"} text-left text-xs`}>
            <thead className="bg-slate-50">
              <tr>
                {settings.columns.map((column) => (
                  <th
                    key={column}
                    className="px-5 py-4 font-bold uppercase text-slate-500"
                  >
                    {column}
                  </th>
                ))}
                <th className="px-5 py-4 font-bold uppercase text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {busy && !records.length ? (
                <tr>
                  <td
                    colSpan={settings.columns.length + 1}
                    className="p-10 text-center text-slate-500"
                  >
                    Loading records...
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record._id} className="border-t border-slate-100">
                    <td className="px-5 py-4 font-bold text-slate-800">
                      {kind === "items" ? (
                        <div className="flex min-w-[220px] items-center gap-3">
                          <ItemThumbnail item={record} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{record.name || "Unnamed item"}</p>
                            <p className="mt-1 truncate text-[11px] font-medium text-slate-500">{record.description || record.code || "No description"}</p>
                          </div>
                        </div>
                      ) : valueFor(record, settings.columns[0])}
                    </td>
                    {settings.columns.slice(1).map((column) => (
                      <td key={column} className="px-5 py-4 text-slate-600">
                        {column === "gps" ? (
                          <a href={mapUrlFor(record)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-2.5 py-1.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50">
                            <MapPin className="h-3.5 w-3.5" />Open GPS
                          </a>
                        ) : valueFor(record, column)}
                      </td>
                    ))}
                    <td className="px-5 py-4">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => openEdit(record)}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          title={record.isActive ? "Deactivate" : "Activate"}
                          onClick={() => void toggle(record)}
                          className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                        >
                          {record.isActive ? (
                            <X className="h-4 w-4" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                        </button>
                        {kind !== "locations" && (
                          <button
                            type="button"
                            disabled={busy}
                            title="Delete"
                            onClick={() => void remove(record)}
                            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>Showing {pageStart}-{pageEnd} of {totalRecords} {settings.label}s</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page === 1 || busy} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" disabled={page === pageCount || busy} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={save}
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex justify-between">
              <h2 className="text-xl font-black">
                {modal === "add"
                  ? `Add ${settings.label}`
                  : `Edit ${settings.label}`}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {settings.fields.map(([field, label]) => (
                <label key={field} className="text-xs font-bold text-slate-700">
                  {label}
                  <input
                    required={["name", "code", "unit", "city"].includes(field)}
                    value={form[field] || ""}
                    onChange={updateForm(field)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </label>
              ))}
              {kind === "items" && (
                <>
                  <label className="text-xs font-bold text-slate-700 sm:col-span-2">
                    Item image URL
                    <input
                      type="url"
                      value={form.imageUrl || ""}
                      onChange={updateForm("imageUrl")}
                      placeholder="https://example.com/item-image.jpg"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <span className="mt-1 block text-[10px] font-normal text-slate-500">Optional HTTPS image URL. Leave blank to use the catalog photo matched to this item code.</span>
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    Unit cost (ETB)
                    <input type="number" min="0" step="0.01" value={form.unitCost ?? ""} onChange={updateForm("unitCost")} placeholder="Enter approved price" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
                    <span className="mt-1 block text-[10px] font-normal text-slate-500">Used for stock value reporting and approved request total costs. Leave blank only when the price is not yet configured.</span>
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    Category
                    <select
                      required
                      disabled={!categories.length}
                      value={form.category}
                      onChange={updateForm("category")}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    >
                      <option value="">{categories.length ? "Select category" : "No active categories available"}</option>
                      {categories.map((category) => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    {!categories.length && onNavigate && (
                      <button type="button" onClick={() => { setModal(null); onNavigate("Categories"); }} className="mt-2 text-[11px] font-bold text-blue-700 hover:text-blue-900">
                        Open Categories management
                      </button>
                    )}
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    Material type
                    <select
                      value={form.materialType}
                      onChange={updateForm("materialType")}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    >
                      <option value="consumable">Consumable</option>
                      <option value="non_consumable">Non-consumable</option>
                    </select>
                  </label>
                </>
              )}
              {kind === "locations" && (
                <>
                  <label className="text-xs font-bold text-slate-700">
                    Type
                    <select
                      value={form.type}
                      onChange={updateForm("type")}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    >
                      <option>Store</option>
                      <option>Warehouse</option>
                    </select>
                  </label>
                  <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-[10px] leading-5 text-blue-800 sm:col-span-2">
                    <p className="flex items-center gap-1.5 font-extrabold"><MapPin className="h-3.5 w-3.5" />GPS preview</p>
                    <p className="mt-1">The GPS action uses this saved city and address to open a map search. No coordinates are stored or guessed.</p>
                  </div>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg border px-4 py-2.5 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                disabled={busy}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"
              >
                {busy ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
