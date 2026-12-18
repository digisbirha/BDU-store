import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from "lucide-react";
import Papa from "papaparse";
import masterDataService from "../../services/masterDataService";
import { suggestCategoryMatch } from "../../utils/categoryMatching";

const maximumRows = 100;
const maximumFileSize = 1024 * 1024;
const supportedExtensions = new Set(["csv", "tsv", "txt", "xlsx", "xls", "xlsm", "xlsb", "ods"]);
const requiredColumns = ["name", "code", "category", "unit", "materialType"];
const templateColumns = [...requiredColumns, "description", "unitCost", "imageUrl"];
const categoryMismatchMessage = "Map this spreadsheet value to an active category.";
const normalizeCategoryName = (value) => String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const headerAliases = {
  name: "name",
  itemname: "name",
  code: "code",
  itemcode: "code",
  category: "category",
  categoryname: "category",
  unit: "unit",
  unitofmeasure: "unit",
  description: "description",
  materialtype: "materialType",
  unitcost: "unitCost",
  imageurl: "imageUrl",
};

const normalizeHeader = (header) => {
  const cleanHeader = String(header ?? "").replace(/^\uFEFF/, "").trim();
  return headerAliases[cleanHeader.toLowerCase().replace(/[\s_-]/g, "")] || cleanHeader;
};

const downloadCsv = (filename, rows) => {
  const content = rows.map((row) => row.map((value) => {
    const text = String(value ?? "");
    const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safeText.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const buildPreview = (headers, data, categories) => {
  const normalizedHeaders = headers.map(normalizeHeader);
  const missingColumns = requiredColumns.filter((column) => !normalizedHeaders.includes(column));
  if (missingColumns.length) throw new Error(`Missing required columns: ${missingColumns.join(", ")}.`);
  if (!data.length) throw new Error("The file does not contain any item rows.");
  if (data.length > maximumRows) throw new Error(`This file contains ${data.length} rows. Upload no more than ${maximumRows} items at a time.`);

  const categoryByName = new Map(categories.map((category) => [normalizeCategoryName(category.name), category.name]));
  const seenCodes = new Map();
  return data.map(({ record, row }, index) => {
    const rawCost = record.unitCost;
    const normalizedCost = typeof rawCost === "string" ? rawCost.trim().replaceAll(",", "") : rawCost;
    const sourceCategory = String(record.category ?? "").trim();
    const matchedCategory = categoryByName.get(normalizeCategoryName(sourceCategory));
    const item = {
      name: String(record.name ?? "").trim(),
      code: String(record.code ?? "").trim().toUpperCase(),
      category: matchedCategory || sourceCategory,
      unit: String(record.unit ?? "").trim(),
      materialType: String(record.materialType ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_"),
      description: String(record.description ?? "").trim(),
      unitCost: normalizedCost === "" || normalizedCost === null || normalizedCost === undefined ? 0 : Number(normalizedCost),
      imageUrl: String(record.imageUrl ?? "").trim(),
    };
    const sourceRow = row || index + 2;
    const issues = [];

    if (!item.name) issues.push("Name is required.");
    if (!item.code) issues.push("Code is required.");
    if (!item.unit) issues.push("Unit is required.");
    if (!item.category) issues.push("Category is required.");
    else if (!matchedCategory) issues.push(categoryMismatchMessage);
    if (!["consumable", "non_consumable"].includes(item.materialType)) issues.push("Type must be consumable or non_consumable.");
    if (!Number.isFinite(item.unitCost) || item.unitCost < 0) issues.push("Unit cost must be zero or greater.");
    if (item.imageUrl && (item.imageUrl.length > 1000 || !/^https?:\/\/\S+$/i.test(item.imageUrl))) issues.push("Image URL must use HTTP or HTTPS.");
    if (item.code && seenCodes.has(item.code)) issues.push(`Code duplicates row ${seenCodes.get(item.code)}.`);
    else if (item.code) seenCodes.set(item.code, sourceRow);
    return { row: sourceRow, item, sourceCategory, issues };
  });
};

const parseCsv = (file, categories) => new Promise((resolve, reject) => {
  Papa.parse(file, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
    complete: ({ data, errors, meta }) => {
      if (errors.length) {
        reject(new Error(`CSV parsing stopped at row ${(errors[0].row || 0) + 2}: ${errors[0].message}`));
        return;
      }
      try {
        resolve(buildPreview(meta.fields || [], data.map((record, index) => ({ record, row: index + 2 })), categories));
      } catch (error) {
        reject(error);
      }
    },
    error: (error) => reject(new Error(error.message || "The CSV file could not be read.")),
  });
});

const parseWorkbook = async (file, categories) => {
  const XLSX = await import("@e965/xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", sheetRows: maximumRows + 2 });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error("The workbook does not contain any worksheets.");
  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet?.["!ref"]) throw new Error("The first worksheet is empty.");
  const range = XLSX.utils.decode_range(sheet["!ref"]);
  const headers = [];
  for (let column = range.s.c; column <= range.e.c; column += 1) {
    const cell = sheet[XLSX.utils.encode_cell({ r: range.s.r, c: column })];
    headers.push(normalizeHeader(cell?.w ?? cell?.v ?? ""));
  }
  const data = [];
  for (let rowIndex = range.s.r + 1; rowIndex <= range.e.r; rowIndex += 1) {
    const record = {};
    let hasValues = false;
    for (let column = range.s.c; column <= range.e.c; column += 1) {
      const header = headers[column - range.s.c];
      if (!header) continue;
      const cell = sheet[XLSX.utils.encode_cell({ r: rowIndex, c: column })];
      const value = header === "unitCost" ? cell?.v ?? cell?.w ?? "" : cell?.w ?? cell?.v ?? "";
      record[header] = value;
      if (String(value).trim()) hasValues = true;
    }
    if (hasValues) data.push({ record, row: rowIndex + 1 });
  }
  return buildPreview(headers, data, categories);
};

export default function BulkItemUploadDialog({ categories, onClose, onImported, onNavigate }) {
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [results, setResults] = useState([]);
  const [categoryMappings, setCategoryMappings] = useState({});
  const [error, setError] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const readyCount = rows.filter((entry) => entry.issues.length === 0).length;
  const createdCount = results.filter((result) => result.success).length;

  const readFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setRows([]);
    setResults([]);
    setCategoryMappings({});
    setError("");
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!supportedExtensions.has(extension)) {
      setError("Choose a CSV, Excel, or OpenDocument spreadsheet file.");
      return;
    }
    if (file.size > maximumFileSize) {
      setError("The spreadsheet file must be 1 MB or smaller.");
      return;
    }
    setParsing(true);
    try {
      const parsedRows = await (["csv", "tsv", "txt"].includes(extension) ? parseCsv(file, categories) : parseWorkbook(file, categories));
      const unmatchedCategories = [...new Set(parsedRows
        .filter((entry) => entry.issues.includes(categoryMismatchMessage))
        .map((entry) => entry.sourceCategory))];
      const mappings = Object.fromEntries(unmatchedCategories.map((name) => [normalizeCategoryName(name), suggestCategoryMatch(name, categories)]));
      setRows(parsedRows.map((entry) => {
        const category = mappings[normalizeCategoryName(entry.sourceCategory)];
        return category
          ? { ...entry, item: { ...entry.item, category }, issues: entry.issues.filter((issue) => issue !== categoryMismatchMessage) }
          : entry;
      }));
      setCategoryMappings(mappings);
    } catch (parseError) {
      setError(parseError.message || "The spreadsheet file could not be read.");
    } finally {
      setParsing(false);
    }
  };

  const updateCategoryMapping = (sourceCategory, targetCategory) => {
    const sourceKey = normalizeCategoryName(sourceCategory);
    setError("");
    setCategoryMappings((current) => ({ ...current, [sourceKey]: targetCategory }));
    setRows((current) => current.map((entry) => {
      if (normalizeCategoryName(entry.sourceCategory) !== sourceKey) return entry;
      const issues = entry.issues.filter((issue) => issue !== categoryMismatchMessage);
      if (!targetCategory) issues.push(categoryMismatchMessage);
      return {
        ...entry,
        item: { ...entry.item, category: targetCategory || entry.sourceCategory },
        issues,
      };
    }));
  };

  const submit = async () => {
    if (saving || parsing || readyCount === 0) return;
    setSaving(true);
    setError("");
    try {
      const validRows = rows.filter((entry) => entry.issues.length === 0);
      const response = await masterDataService.bulkCreateItems(validRows.map(({ row, item }) => ({ ...item, row })));
      const serverResults = response.data?.data?.results;
      if (!Array.isArray(serverResults)) throw new Error("The server did not return item import results.");
      const localFailures = rows
        .filter((entry) => entry.issues.length > 0)
        .map(({ row, item, issues }) => ({ row, name: item.name, code: item.code, success: false, message: issues.join(" ") }));
      const nextResults = [...serverResults, ...localFailures].sort((a, b) => a.row - b.row);
      setResults(nextResults);
      const created = nextResults.filter((result) => result.success).length;
      await onImported(created);
    } catch (requestError) {
      const message = requestError.response?.data?.message || requestError.response?.data?.error;
      if (requestError.response?.status === 404 && /^route not found:/i.test(message || "")) {
        setError(`${message} The API server may be running an older version; restart it from this workspace and retry. No items were imported.`);
      } else {
        setError(message || requestError.message || "The item upload could not be completed.");
      }
    } finally {
      setSaving(false);
    }
  };

  const downloadTemplate = () => downloadCsv("bdu-item-catalog-template.csv", [
    templateColumns,
    ["A4 Copy Paper", "OFF-001", categories[0]?.name || "Category Name", "ream", "consumable", "Standard white copy paper", "250", ""],
  ]);
  const downloadExcelTemplate = async () => {
    try {
      const XLSX = await import("@e965/xlsx");
      const workbook = XLSX.utils.book_new();
      const sheet = XLSX.utils.aoa_to_sheet([
        templateColumns,
        ["A4 Copy Paper", "OFF-001", categories[0]?.name || "Category Name", "ream", "consumable", "Standard white copy paper", 250, ""],
      ]);
      XLSX.utils.book_append_sheet(workbook, sheet, "Items");
      XLSX.writeFile(workbook, "bdu-item-catalog-template.xlsx", { compression: true });
      setError("");
    } catch (templateError) {
      setError(templateError.message || "The Excel template could not be generated.");
    }
  };
  const downloadResults = () => downloadCsv("bdu-item-catalog-import-results.csv", [
    ["row", "name", "code", "result", "details"],
    ...results.map((result) => [result.row, result.name, result.code, result.success ? "Created" : "Failed", result.success ? "Item created" : result.message]),
  ]);
  const chooseAnotherFile = () => {
    setFileName("");
    setRows([]);
    setResults([]);
    setCategoryMappings({});
    setError("");
    fileInputRef.current?.click();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-3 sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="bulk-items-title" className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Catalog management</p>
            <h2 id="bulk-items-title" className="mt-1 text-xl font-black text-slate-900">Bulk item upload</h2>
            <p className="mt-1 text-xs text-slate-500">Create up to {maximumRows} catalog items from a reviewed spreadsheet.</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close bulk item upload" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
        </header>
        <div className="space-y-4 overflow-y-auto p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <div className="flex items-start gap-3"><FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" /><div><p className="text-xs font-bold text-slate-800">Use a catalog template</p><p className="mt-1 break-words text-[11px] leading-5 text-slate-600">Required: name, code, category, unit, materialType. Optional: description, unitCost, imageUrl.</p></div></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => { void downloadExcelTemplate(); }} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"><Download className="h-4 w-4" />Excel template</button><button type="button" onClick={downloadTemplate} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />CSV template</button></div>
          </div>
          <div className={`rounded-lg border px-3 py-2.5 text-[11px] leading-5 ${categories.length ? "border-slate-200 bg-slate-50 text-slate-600" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
            {categories.length
              ? <>Category must match an active category by name. Material type must be <code>consumable</code> or <code>non_consumable</code>. Blank unit cost defaults to 0. Existing codes are never overwritten; duplicate rows are reported. Excel workbooks use the first worksheet.</>
              : <div className="flex flex-wrap items-center justify-between gap-2"><span>There are no active categories yet. Create an active category before importing catalog items.</span>{onNavigate && <button type="button" onClick={() => { onClose(); onNavigate("Categories"); }} className="rounded-md border border-amber-300 bg-white px-2.5 py-1.5 font-bold text-amber-900 hover:bg-amber-100">Open categories</button>}</div>}
          </div>
          <input ref={fileInputRef} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.xlsb,.ods,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" className="hidden" onChange={(event) => { void readFile(event.target.files?.[0]); event.target.value = ""; }} />
          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={(event) => { if (event.target === event.currentTarget) setDragging(false); }}
            onDrop={(event) => { event.preventDefault(); setDragging(false); void readFile(event.dataTransfer.files?.[0]); }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${dragging ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-slate-50/70"}`}
          >
            <Upload className="h-6 w-6 text-blue-700" />
            <p className="mt-2 text-sm font-bold text-slate-800">{fileName || "Drop a CSV file here"}</p>
            <p className="mt-1 text-[11px] text-slate-500">CSV/TSV, Excel (.xlsx/.xls), or ODS · up to 1 MB and {maximumRows} items</p>
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={parsing || saving} className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50">{parsing ? "Reading file..." : "Choose file"}</button>
          </div>
          {Object.keys(categoryMappings).length > 0 && <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <h3 className="text-xs font-extrabold text-slate-800">Map spreadsheet categories</h3>
            <p className="mt-1 text-[11px] leading-5 text-slate-600">Suggested matches are preselected when category names are recognizable. Review or change them; each mapping applies to every matching row.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{Object.entries(categoryMappings).map(([sourceKey, targetCategory]) => {
              const sourceCategory = rows.find((entry) => normalizeCategoryName(entry.sourceCategory) === sourceKey)?.sourceCategory || sourceKey;
              return <label key={sourceKey} className="block text-[11px] font-bold text-slate-700">{sourceCategory}<select value={targetCategory} onChange={(event) => updateCategoryMapping(sourceCategory, event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"><option value="">Select active category</option>{categories.map((category) => <option key={category._id} value={category.name}>{category.name}</option>)}</select></label>;
            })}</div>
          </section>}
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}
          {rows.length > 0 && <section className="overflow-hidden rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3"><div><h3 className="text-xs font-extrabold text-slate-800">Import preview</h3><p className="mt-1 text-[10px] text-slate-500">{fileName}</p></div><span className="text-xs font-bold text-slate-700">{readyCount} ready · {rows.length - readyCount} need review</span></div>
            <div className="max-h-64 overflow-auto"><table className="w-full min-w-[800px] text-left text-[11px]"><thead className="sticky top-0 bg-white text-[9px] uppercase tracking-wide text-slate-500"><tr>{["CSV row", "Item", "Code", "Category", "Unit", "Material type", "Validation"].map((heading) => <th key={heading} className="border-b border-slate-100 px-3 py-2.5">{heading}</th>)}</tr></thead><tbody>{rows.map(({ row, item, issues }) => <tr key={row} className="border-b border-slate-50 last:border-0"><td className="px-3 py-2.5 text-slate-500">{row}</td><td className="px-3 py-2.5 font-semibold text-slate-800">{item.name || "—"}</td><td className="px-3 py-2.5 text-slate-600">{item.code || "—"}</td><td className="px-3 py-2.5 text-slate-600">{item.category || "—"}</td><td className="px-3 py-2.5 text-slate-600">{item.unit || "—"}</td><td className="px-3 py-2.5 text-slate-600">{item.materialType || "—"}</td><td className="px-3 py-2.5">{issues.length ? <span className="inline-flex items-start gap-1 text-rose-700"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{issues.join(" ")}</span> : <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />Ready</span>}</td></tr>)}</tbody></table></div>
          </section>}
          {results.length > 0 && <section className="overflow-hidden rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3"><div><h3 className="text-xs font-extrabold text-slate-800">Import results</h3><p className="mt-1 text-[11px] text-slate-600">{createdCount} created · {results.length - createdCount} skipped or failed</p></div><button type="button" onClick={downloadResults} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"><Download className="h-4 w-4" />Download report</button></div>
            <div className="max-h-48 overflow-auto"><table className="w-full min-w-[560px] text-left text-[11px]"><thead className="sticky top-0 bg-white text-[9px] uppercase tracking-wide text-slate-500"><tr>{["CSV row", "Item", "Code", "Result", "Details"].map((heading) => <th key={heading} className="border-b border-slate-100 px-3 py-2.5">{heading}</th>)}</tr></thead><tbody>{results.map((result) => <tr key={`${result.row}-${result.code}`} className="border-b border-slate-50 last:border-0"><td className="px-3 py-2.5 text-slate-500">{result.row}</td><td className="px-3 py-2.5 font-semibold text-slate-800">{result.name || "—"}</td><td className="px-3 py-2.5 text-slate-600">{result.code || "—"}</td><td className={`px-3 py-2.5 font-bold ${result.success ? "text-emerald-700" : "text-rose-700"}`}>{result.success ? "Created" : "Failed"}</td><td className="px-3 py-2.5 text-slate-600">{result.success ? "Item added to the catalog." : result.message}</td></tr>)}</tbody></table></div>
          </section>}
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-7">
          <span className="text-[10px] text-slate-500">{rows.length ? `${rows.length - readyCount} rows need review and will be skipped.` : "Items are validated and audited individually."}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Close</button>
            {results.length === 0
              ? <button type="button" onClick={() => void submit()} disabled={!readyCount || parsing || saving} className="rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Uploading..." : `Import ${readyCount || ""} ready items`}</button>
              : <button type="button" onClick={chooseAnotherFile} disabled={saving} className="rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50">Upload another CSV</button>}
          </div>
        </footer>
      </section>
    </div>
  );
}
