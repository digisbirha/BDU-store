import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Download, Edit3, FileSpreadsheet, Filter, Plus, Search, Shield, Upload, UserRound, Users, X } from 'lucide-react';
import Papa from 'papaparse';
import userService from '../../services/userService';
import { DEPARTMENTS, normalizeDepartment } from '../../utils/constants';
import { normalizeUserRole } from '../../../../shared/userAccountNormalization.js';

const roles = [
  ['requester', 'Employee / Requester'],
  ['head', 'Head'],
  ['clerk', 'Clerk'],
  ['storekeeper', 'Storekeeper'],
  ['property_admin', 'Property Administrator'],
  ['admin', 'Admin'],
];
const departments = Array.isArray(DEPARTMENTS) ? DEPARTMENTS : [];
const emptyForm = { name: '', email: '', password: '', employeeId: '', role: 'requester', department: '' };
const bulkColumns = ['name', 'email', 'employeeId', 'role', 'department', 'password'];
const maximumBulkRows = 100;
const maximumUploadSize = 1024 * 1024;
const supportedBulkExtensions = new Set(['csv', 'tsv', 'txt', 'xlsx', 'xls', 'xlsm', 'xlsb', 'ods']);
const accountHeaderAliases = {
  fullname: 'name',
  employeename: 'name',
  emailaddress: 'email',
  useremail: 'email',
  employeeid: 'employeeId',
  employeenumber: 'employeeId',
  staffid: 'employeeId',
  staffnumber: 'employeeId',
  userrole: 'role',
  accountrole: 'role',
  dept: 'department',
  temporarypassword: 'password',
  temppassword: 'password',
  initialpassword: 'password',
};
const statusOf = (user) => user.status || (user.isActive ? 'active' : 'suspended');
const apiErrorMessage = (error, fallback) => {
  const message = error.response?.data?.message || error.response?.data?.error;
  if (error.response?.status === 404 && /^route not found:/i.test(message || '')) {
    return `${message} The API server may be running an older version; restart it from this workspace and try again. No accounts were created.`;
  }
  return message || (error.response ? `Request failed with status ${error.response.status}.` : 'The server could not be reached. Make sure the BDU Smart Store API is running.') || fallback;
};
const responsePayload = (response) => response?.data && typeof response.data === 'object' ? response.data : {};
const responseData = (response) => {
  const payload = responsePayload(response);
  return Array.isArray(payload) ? payload : Array.isArray(payload.data) ? payload.data : [];
};

const normalizeAccountHeader = (header) => {
  const cleanHeader = String(header ?? '').replace(/^\uFEFF/, '').trim();
  const normalized = cleanHeader.toLowerCase().replace(/[\s_-]/g, '');
  if (bulkColumns.some((column) => column.toLowerCase() === normalized)) {
    return bulkColumns.find((column) => column.toLowerCase() === normalized);
  }
  return accountHeaderAliases[normalized] || cleanHeader;
};
const normalizeChoice = (value) => String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, ' ');

const downloadCsv = (filename, rows) => {
  const csv = rows.map((row) => row.map((value) => {
    const text = String(value ?? '');
    const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safeText.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const validateBulkAccounts = (entries) => {
  const seenEmails = new Map();
  const seenEmployeeIds = new Map();
  return entries.map((entry) => {
    const { account, row } = entry;
    const issues = [];
    if (!account.name) issues.push('Name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email)) issues.push('Enter a valid email address.');
    if (!account.employeeId) issues.push('Employee ID is required.');
    if (account.password.length < 8) issues.push('Temporary password must contain at least 8 characters.');
    if (!roles.some(([value]) => value === account.role)) issues.push('Select a supported role.');
    if (!departments.includes(account.department)) issues.push('Select a department from the system list.');
    if (account.email && seenEmails.has(account.email)) issues.push(`Email duplicates row ${seenEmails.get(account.email)}.`);
    else if (account.email) seenEmails.set(account.email, row);
    const employeeKey = account.employeeId.toLowerCase();
    if (employeeKey && seenEmployeeIds.has(employeeKey)) issues.push(`Employee ID duplicates row ${seenEmployeeIds.get(employeeKey)}.`);
    else if (employeeKey) seenEmployeeIds.set(employeeKey, row);
    return { ...entry, issues };
  });
};

const parseBulkRecords = (headers, data) => {
  const normalizedHeaders = headers.map(normalizeAccountHeader);
  const missingColumns = bulkColumns.filter((column) => !normalizedHeaders.includes(column));
  if (missingColumns.length) throw new Error(`Missing required columns: ${missingColumns.join(', ')}.`);
  if (!data.length) throw new Error('The file does not contain any account rows.');
  if (data.length > maximumBulkRows) throw new Error(`This file contains ${data.length} rows. Upload no more than ${maximumBulkRows} accounts at a time.`);

  return validateBulkAccounts(data.map(({ record, row }, index) => {
    const rawRole = String(record.role ?? '').trim();
    const normalizedRole = normalizeChoice(rawRole);
    const matchedRole = roles.find(([value, label]) => normalizeChoice(value) === normalizedRole || normalizeChoice(label) === normalizedRole);
    const role = matchedRole?.[0] || normalizeUserRole(rawRole) || rawRole;
    const rawDepartment = String(record.department ?? '').trim();
    const matchedDepartment = normalizeDepartment(rawDepartment);
    const account = {
      name: String(record.name ?? '').trim(),
      email: String(record.email ?? '').trim().toLowerCase(),
      employeeId: String(record.employeeId ?? '').trim(),
      role,
      department: matchedDepartment || rawDepartment,
      password: String(record.password ?? ''),
    };
    const sourceRow = row || index + 2;
    return { row: sourceRow, account, sourceRole: rawRole, sourceDepartment: rawDepartment };
  }));
};

const parseBulkCsv = (file) => new Promise((resolve, reject) => {
  Papa.parse(file, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normalizeAccountHeader,
    complete: ({ data, errors, meta }) => {
      if (errors.length) {
        reject(new Error(`CSV parsing stopped at row ${(errors[0].row || 0) + 2}: ${errors[0].message}`));
        return;
      }
      try {
        resolve(parseBulkRecords(meta.fields || [], data.map((record, index) => ({ record, row: index + 2 }))));
      } catch (error) {
        reject(error);
      }
    },
    error: (error) => reject(new Error(error.message || 'The CSV file could not be read.')),
  });
});

const parseBulkWorkbook = async (file) => {
  const XLSX = await import('@e965/xlsx');
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', sheetRows: maximumBulkRows + 2 });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error('The workbook does not contain any worksheets.');
  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet?.['!ref']) throw new Error('The first worksheet is empty.');
  const range = XLSX.utils.decode_range(sheet['!ref']);
  const headers = [];
  for (let column = range.s.c; column <= range.e.c; column += 1) {
    const cell = sheet[XLSX.utils.encode_cell({ r: range.s.r, c: column })];
    headers.push(normalizeAccountHeader(cell?.w ?? cell?.v ?? ''));
  }
  const data = [];
  for (let rowIndex = range.s.r + 1; rowIndex <= range.e.r; rowIndex += 1) {
    const record = {};
    let hasValues = false;
    for (let column = range.s.c; column <= range.e.c; column += 1) {
      const header = headers[column - range.s.c];
      if (!header) continue;
      const cell = sheet[XLSX.utils.encode_cell({ r: rowIndex, c: column })];
      const value = header === 'password' ? cell?.v ?? cell?.w ?? '' : cell?.w ?? cell?.v ?? '';
      record[header] = value;
      if (String(value).trim()) hasValues = true;
    }
    if (hasValues) data.push({ record, row: rowIndex + 1 });
  }
  return parseBulkRecords(headers, data);
};

function BulkUploadDialog({ fileName, rows, results, error, parsing, saving, dragging, fileInputRef, onDragChange, onFile, onAccountChange, onClose, onImport, onTemplate, onExcelTemplate, onResults, onChooseAnother }) {
  const readyCount = rows.filter((row) => row.issues.length === 0).length;
  const unresolvedCount = rows.length - readyCount;
  const createdCount = results.filter((result) => result.success).length;
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="bulk-upload-title" className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
      <header className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
        <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">User Management</p><h3 id="bulk-upload-title" className="mt-1 text-xl font-black text-slate-900">Bulk account upload</h3><p className="mt-1 text-xs text-slate-500">Import up to {maximumBulkRows} employee accounts in one batch.</p></div>
        <button type="button" onClick={onClose} disabled={saving} aria-label="Close bulk upload" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
      </header>
      <div className="space-y-4 overflow-y-auto p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <div className="flex items-start gap-3"><FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" /><div><p className="text-xs font-bold text-slate-800">Use the required account columns</p><p className="mt-1 break-words text-[11px] leading-5 text-slate-600">name, email, employeeId, role, department, password</p></div></div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={onExcelTemplate} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"><Download className="h-4 w-4" />Excel template</button><button type="button" onClick={onTemplate} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />CSV template</button></div>
        </div>
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-5 text-amber-900"><strong>Credential handling:</strong> Every row needs a temporary password of at least 8 characters. Passwords are never shown in the preview or import report. Transfer the file securely and delete it after use. Excel workbooks use the first worksheet.</p>
        <input ref={fileInputRef} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.xlsb,.ods,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" className="hidden" onChange={(event) => { onFile(event.target.files?.[0]); event.target.value = ''; }} />
        <div onDragOver={(event) => { event.preventDefault(); onDragChange(true); }} onDragLeave={(event) => { if (event.target === event.currentTarget) onDragChange(false); }} onDrop={(event) => { event.preventDefault(); onDragChange(false); onFile(event.dataTransfer.files?.[0]); }} className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${dragging ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50/70'}`}>
          <Upload className="h-6 w-6 text-blue-700" /><p className="mt-2 text-sm font-bold text-slate-800">{fileName || 'Drop an account file here'}</p><p className="mt-1 text-[11px] text-slate-500">CSV/TSV, Excel (.xlsx/.xls), or ODS · up to 1 MB and {maximumBulkRows} accounts</p>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={parsing || saving} className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50">{parsing ? 'Reading file...' : 'Choose file'}</button>
        </div>
        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}
        {rows.length > 0 && <section className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3"><div><h4 className="text-xs font-extrabold text-slate-800">Import preview</h4><p className="mt-1 text-[10px] text-slate-500">{fileName}</p>{unresolvedCount > 0 && <p className="mt-1 text-[10px] text-amber-700">Use the role and department menus to resolve matches; correct other validation issues in the source file.</p>}</div><span className="text-xs font-bold text-slate-700">{readyCount} ready · {unresolvedCount} need review</span></div>
          <div className="max-h-64 overflow-auto"><table className="w-full min-w-[900px] text-left text-[11px]"><thead className="sticky top-0 bg-white text-[9px] uppercase tracking-wide text-slate-500"><tr>{['File row', 'Employee', 'Email', 'Employee ID', 'Role', 'Department', 'Validation'].map((heading) => <th key={heading} className="border-b border-slate-100 px-3 py-2.5">{heading}</th>)}</tr></thead><tbody>{rows.map(({ row, account, sourceRole, sourceDepartment, issues }) => <tr key={row} className="border-b border-slate-50 last:border-0"><td className="px-3 py-2.5 text-slate-500">{row}</td><td className="px-3 py-2.5 font-semibold text-slate-800">{account.name || '—'}</td><td className="px-3 py-2.5 text-slate-600">{account.email || '—'}</td><td className="px-3 py-2.5 text-slate-600">{account.employeeId || '—'}</td><td className="px-3 py-2.5"><select aria-label={`Role for file row ${row}`} value={roles.some(([value]) => value === account.role) ? account.role : ''} disabled={saving || parsing || results.length > 0} onChange={(event) => onAccountChange(row, 'role', event.target.value)} className="w-full min-w-[150px] rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-700 disabled:bg-slate-50"><option value="">{sourceRole ? `Choose role (${sourceRole})` : 'Choose role'}</option>{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td><td className="px-3 py-2.5"><select aria-label={`Department for file row ${row}`} value={departments.includes(account.department) ? account.department : ''} disabled={saving || parsing || results.length > 0} onChange={(event) => onAccountChange(row, 'department', event.target.value)} className="w-full min-w-[165px] rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-700 disabled:bg-slate-50"><option value="">{sourceDepartment ? `Choose department (${sourceDepartment})` : 'Choose department'}</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></td><td className="px-3 py-2.5">{issues.length ? <span className="inline-flex max-w-[190px] items-start gap-1 text-rose-700"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{issues.join(' ')}</span></span> : <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />Ready</span>}</td></tr>)}</tbody></table></div>
        </section>}
        {results.length > 0 && <section className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3"><div><h4 className="text-xs font-extrabold text-slate-800">Import results</h4><p className="mt-1 text-[11px] text-slate-600">{createdCount} created · {results.length - createdCount} failed</p></div><button type="button" onClick={onResults} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"><Download className="h-4 w-4" />Download report</button></div>
          <div className="max-h-56 overflow-auto"><table className="w-full min-w-[560px] text-left text-[11px]"><thead className="sticky top-0 bg-white text-[9px] uppercase tracking-wide text-slate-500"><tr>{['File row', 'Email', 'Result', 'Details'].map((heading) => <th key={heading} className="border-b border-slate-100 px-3 py-2.5">{heading}</th>)}</tr></thead><tbody>{results.map((result) => <tr key={`${result.row}-${result.email || result.user?.email}`} className="border-b border-slate-50 last:border-0"><td className="px-3 py-2.5 text-slate-500">{result.row}</td><td className="px-3 py-2.5 text-slate-700">{result.user?.email || result.email}</td><td className={`px-3 py-2.5 font-bold ${result.success ? 'text-emerald-700' : 'text-rose-700'}`}>{result.success ? 'Created' : 'Failed'}</td><td className="px-3 py-2.5 text-slate-600">{result.success ? `${result.user.name} added as ${roles.find(([value]) => value === result.user.role)?.[1] || result.user.role}.` : result.message}</td></tr>)}</tbody></table></div>
        </section>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-7"><span className="text-[10px] text-slate-500">{unresolvedCount ? `Correct ${unresolvedCount} row${unresolvedCount === 1 ? '' : 's'} in the preview before importing.` : 'Accounts are activated immediately and audited individually.'}</span><div className="flex items-center gap-2"><button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Close</button>{results.length === 0 ? <button type="button" onClick={onImport} disabled={!rows.length || unresolvedCount > 0 || parsing || saving} className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Importing accounts...' : unresolvedCount ? `Fix ${unresolvedCount} rows to continue` : `Import ${rows.length || ''} accounts`}</button> : <button type="button" onClick={onChooseAnother} className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700">Upload another file</button>}</div></footer>
    </section>
  </div>;
}

function SummaryCard({ label, value, icon: Icon, tone }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><p className={`text-xs font-bold ${tone}`}>{label}</p><p className="mt-2 text-3xl font-black text-slate-900">{value}</p><p className="mt-2 text-[11px] text-slate-500">Live from the authorization database</p></div><span className={`rounded-xl p-3 ${tone.replace('text-', 'bg-').replace('600', '100')}`}><Icon className={`h-5 w-5 ${tone}`} /></span></div></div>;
}

export default function AdminUserManagementView() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [summary, setSummary] = useState({ total: 0, active: 0, pending: 0, suspended: 0 });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [continueAdding, setContinueAdding] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [bulkFileName, setBulkFileName] = useState('');
  const [bulkRows, setBulkRows] = useState([]);
  const [bulkResults, setBulkResults] = useState([]);
  const [bulkError, setBulkError] = useState('');
  const [bulkParsing, setBulkParsing] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkDragging, setBulkDragging] = useState(false);
  const bulkFileInputRef = useRef(null);
  const pageSize = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await userService.list({ search: debouncedQuery || undefined, role: roleFilter === 'All' ? undefined : roleFilter, status: statusFilter === 'All' ? undefined : statusFilter, department: departmentFilter === 'All' ? undefined : departmentFilter, page, limit: pageSize });
      const payload = responsePayload(response);
      setUsers(responseData(response));
      setPagination(payload.pagination || pagination);
      setSummary(payload.summary || summary);
      setNotice('');
    } catch (error) {
      setNotice(apiErrorMessage(error, 'Unable to load user accounts.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, roleFilter, statusFilter, departmentFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadUsers(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const updateForm = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const openAdd = () => { setForm(emptyForm); setModal('add'); setNotice(''); setSuccessMessage(''); setContinueAdding(false); };
  const openEdit = (user) => { setForm({ name: user.name || '', email: user.email || '', password: '', employeeId: user.employeeId || '', role: user.role || 'requester', department: user.department || '' }); setModal(user); setNotice(''); setSuccessMessage(''); setContinueAdding(false); };
  const closeModal = () => { if (!saving) setModal(null); };

  const saveUser = async (event) => {
    event.preventDefault();
    const shouldContinueAdding = continueAdding;
    setSaving(true);
    setNotice('');
    setSuccessMessage('');
    try {
      if (modal === 'add') {
        const response = await userService.create(form);
        const createdUser = response.data?.data;
        if (!createdUser?._id) throw new Error('The server did not return the newly created account.');
        setSuccessMessage(`${createdUser.name} was created as a separate ${roles.find(([value]) => value === createdUser.role)?.[1] || createdUser.role} account. They can sign in with ${createdUser.email} and their temporary password.`);
        if (shouldContinueAdding) {
          setForm({ ...emptyForm, role: form.role, department: form.department });
        }
      } else {
        await userService.updateAccess(modal._id, { name: form.name, email: form.email, employeeId: form.employeeId, role: form.role, department: form.department });
        setSuccessMessage('User access was updated successfully.');
      }
      setContinueAdding(false);
      if (!shouldContinueAdding) setModal(null);
      try {
        await loadUsers();
      } catch {
        setNotice('Account saved, but the user list could not be refreshed. Click Refresh to reload it.');
      }
    } catch (error) {
      setNotice(apiErrorMessage(error, 'The user account could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const openBulkUpload = () => {
    setBulkUploadOpen(true);
    setBulkFileName('');
    setBulkRows([]);
    setBulkResults([]);
    setBulkError('');
    setNotice('');
    setSuccessMessage('');
  };

  const closeBulkUpload = () => {
    if (!bulkSaving) {
      setBulkUploadOpen(false);
      setBulkFileName('');
      setBulkRows([]);
      setBulkResults([]);
      setBulkError('');
    }
  };

  const readBulkFile = async (file) => {
    if (!file) return;
    setBulkFileName(file.name);
    setBulkRows([]);
    setBulkResults([]);
    setBulkError('');
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!supportedBulkExtensions.has(extension)) {
      setBulkError('Unsupported file type. Choose CSV, TSV, text, Excel, or ODS.');
      return;
    }
    if (file.size > maximumUploadSize) {
      setBulkError('The account file must be 1 MB or smaller.');
      return;
    }
    setBulkParsing(true);
    try {
      setBulkRows(['csv', 'tsv', 'txt'].includes(extension) ? await parseBulkCsv(file) : await parseBulkWorkbook(file));
    } catch (error) {
      setBulkError(error.message || 'The account file could not be parsed.');
    } finally {
      setBulkParsing(false);
    }
  };

  const updateBulkAccount = (row, field, value) => {
    setBulkRows((current) => validateBulkAccounts(current.map((entry) => (
      entry.row === row ? { ...entry, account: { ...entry.account, [field]: value } } : entry
    ))));
    setBulkError('');
  };

  const submitBulkUpload = async () => {
    if (!bulkRows.length || bulkRows.some((entry) => entry.issues.length) || bulkSaving || bulkParsing) return;
    setBulkSaving(true);
    setBulkError('');
    try {
      const response = await userService.bulkCreate(bulkRows.map(({ account, row }) => ({ ...account, row })));
      const results = response.data?.data?.results || [];
      setBulkResults(results);
      const created = results.filter((result) => result.success).length;
      setSuccessMessage(`${created} of ${results.length} accounts created successfully.`);
      if (created) await loadUsers();
    } catch (error) {
      setBulkError(apiErrorMessage(error, 'The bulk upload could not be completed.'));
    } finally {
      setBulkSaving(false);
    }
  };

  const downloadBulkTemplate = () => downloadCsv('bdu-user-account-template.csv', [bulkColumns]);
  const downloadBulkExcelTemplate = async () => {
    try {
      const XLSX = await import('@e965/xlsx');
      const sheet = XLSX.utils.aoa_to_sheet([bulkColumns]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Accounts');
      XLSX.writeFile(workbook, 'bdu-user-account-template.xlsx');
    } catch (error) {
      setBulkError(error.message || 'The Excel template could not be created.');
    }
  };
  const downloadBulkResults = () => downloadCsv('bdu-user-account-import-results.csv', [
    ['row', 'email', 'result', 'details'],
    ...bulkResults.map((result) => [result.row, result.user?.email || result.email, result.success ? 'Created' : 'Failed', result.success ? 'Account created' : result.message]),
  ]);

  const updateStatus = async (user) => {
    const nextStatus = statusOf(user) === 'active' ? 'suspended' : 'active';
    setUpdatingUserId(user._id);
    setNotice('');
    setSuccessMessage('');
    try {
      await userService.updateStatus(user._id, nextStatus);
      setSuccessMessage(`${user.name} was ${nextStatus === 'active' ? 'activated' : 'suspended'} successfully.`);
      await loadUsers();
    } catch (error) {
      setNotice(apiErrorMessage(error, 'The account status could not be updated.'));
    } finally {
      setUpdatingUserId('');
    }
  };

  const filteredUsers = users;
  const visibleUsers = filteredUsers;
  const changeFilter = (setter) => (event) => { setter(event.target.value); setPage(1); };
  const activeCount = summary.active;
  const pendingCount = summary.pending;
  const suspendedCount = summary.suspended;
  const pageCount = Math.max(1, pagination.pages || Math.ceil(pagination.total / pageSize) || 1);
  const firstRow = pagination.total ? (page - 1) * pageSize + 1 : 0;
  const lastRow = Math.min(page * pageSize, pagination.total);

  return <div className="min-h-full space-y-6 bg-[linear-gradient(135deg,#f7fbff_0%,#eef7ff_55%,#f7faf9_100%)] p-6 lg:p-10">
    {bulkUploadOpen && <BulkUploadDialog fileName={bulkFileName} rows={bulkRows} results={bulkResults} error={bulkError} parsing={bulkParsing} saving={bulkSaving} dragging={bulkDragging} fileInputRef={bulkFileInputRef} onDragChange={setBulkDragging} onFile={(file) => { void readBulkFile(file); }} onAccountChange={updateBulkAccount} onClose={closeBulkUpload} onImport={() => { void submitBulkUpload(); }} onTemplate={downloadBulkTemplate} onExcelTemplate={() => { void downloadBulkExcelTemplate(); }} onResults={downloadBulkResults} onChooseAnother={() => { setBulkFileName(''); setBulkRows([]); setBulkResults([]); setBulkError(''); bulkFileInputRef.current?.click(); }} />}
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">System Administration</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">User Management</h2><p className="mt-2 text-sm text-slate-600">Manage BDU Smart Store accounts, roles, departments, and authorization status.</p></div><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={openBulkUpload} className="flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><Upload className="h-4 w-4" />Bulk Upload</button><button type="button" onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" />Add User</button></div></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Total Users" value={loading ? '...' : summary.total} icon={Users} tone="text-blue-600" /><SummaryCard label="Active Users" value={loading ? '...' : activeCount} icon={UserRound} tone="text-emerald-600" /><SummaryCard label="Pending Approval" value={loading ? '...' : pendingCount} icon={Shield} tone="text-amber-600" /><SummaryCard label="Suspended Users" value={loading ? '...' : suspendedCount} icon={Shield} tone="text-rose-600" /></section>
    {notice && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{notice}</div>}
    {successMessage && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{successMessage}</div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center gap-3"><div className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search name, email, employee ID or department" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-400" /></div><select value={roleFilter} onChange={changeFilter(setRoleFilter)} className="rounded-xl border border-slate-200 px-3 py-3 text-xs"><option value="All">All roles</option>{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select value={statusFilter} onChange={changeFilter(setStatusFilter)} className="rounded-xl border border-slate-200 px-3 py-3 text-xs"><option value="All">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="rejected">Rejected</option></select><select value={departmentFilter} onChange={changeFilter(setDepartmentFilter)} className="rounded-xl border border-slate-200 px-3 py-3 text-xs"><option value="All">All departments</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select><button type="button" onClick={() => void loadUsers()} className="flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-3 text-xs font-bold text-blue-700 hover:bg-blue-50"><Filter className="h-4 w-4" />Refresh</button></div></section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
            <tr>
              {['#', 'Employee', 'Employee ID', 'Email', 'Role', 'Department', 'Status', 'Last Login', 'Actions'].map((heading) => (
                <th key={heading} className="px-4 py-4 font-bold uppercase tracking-wide">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="9" className="px-4 py-12 text-center text-slate-500">Loading user accounts...</td></tr>
            ) : visibleUsers.length === 0 ? (
              <tr><td colSpan="9" className="px-4 py-12 text-center text-slate-500">No users match the selected filters.</td></tr>
            ) : visibleUsers.map((user, index) => {
              const status = statusOf(user);
              return (
                <tr key={user._id} className="border-b border-slate-100 transition-colors hover:bg-slate-50 last:border-0">
                  <td className="px-4 py-4 text-slate-500">{(page - 1) * pageSize + index + 1}</td>
                  <td className="px-4 py-4 font-bold text-slate-800">
                    <span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">{user.name?.charAt(0)?.toUpperCase()}</span>
                    {user.name}
                  </td>
                  <td className="px-4 py-4 text-slate-600">{user.employeeId || 'Not assigned'}</td>
                  <td className="px-4 py-4 text-slate-600">{user.email}</td>
                  <td className="px-4 py-4"><span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">{roles.find(([value]) => value === user.role)?.[1] || user.role}</span></td>
                  <td className="px-4 py-4 text-slate-600">{user.department || 'Unassigned'}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-2.5 py-1 font-bold ${status === 'active' ? 'bg-emerald-100 text-emerald-700' : status === 'pending' ? 'bg-amber-100 text-amber-700' : status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700'}`}>
                      {status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-600">{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Not recorded'}</td>
                  <td className="px-4 py-4">
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openEdit(user)} aria-label={`Edit ${user.name}`} className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {status !== 'pending' && (
                        <button type="button" disabled={Boolean(updatingUserId)} onClick={() => void updateStatus(user)} aria-label={`${status === 'active' ? 'Suspend' : 'Activate'} ${user.name}`} className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-wait disabled:opacity-50">
                          {updatingUserId === user._id ? 'Updating...' : status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-4 text-xs text-slate-500">
        <span aria-live="polite">Showing {firstRow} to {lastRow} of {pagination.total} users</span>
        <nav aria-label="User list pages" className="flex items-center gap-2">
          <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-40">Previous</button>
          <span className="font-bold">Page {page} of {pageCount}</span>
          <button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-40">Next</button>
        </nav>
      </div>
    </section>
    {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><form onSubmit={saveUser} className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h3 className="text-xl font-black text-slate-900">{modal === 'add' ? 'Add User Account' : 'Edit User Access'}</h3><p className="mt-1 text-xs text-slate-500">{modal === 'add' ? 'Create an active account for a BDU employee. The employee can sign in separately with this email and password.' : 'Update the user role and department assignment.'}</p></div><button type="button" onClick={closeModal} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">Full name<input required value={form.name} onChange={updateForm('name')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><label className="text-xs font-bold text-slate-700">Email<input required type="email" value={form.email} onChange={updateForm('email')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><label className="text-xs font-bold text-slate-700">Employee ID<input required value={form.employeeId} onChange={updateForm('employeeId')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>{modal === 'add' && <label className="text-xs font-bold text-slate-700">Temporary password<input required minLength="8" type="password" value={form.password} onChange={updateForm('password')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>}<label className="text-xs font-bold text-slate-700">Role<select value={form.role} onChange={updateForm('role')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-xs font-bold text-slate-700">Department<select required value={form.department} onChange={updateForm('department')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="">Select department</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></label></div><div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" onClick={closeModal} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700">Cancel</button>{modal === 'add' && <button type="submit" onClick={() => setContinueAdding(true)} disabled={saving} className="flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-2.5 text-sm font-bold text-blue-700 disabled:opacity-50">{saving ? 'Saving...' : <><Plus className="h-4 w-4" />Save &amp; Add Another</>}</button>}<button type="submit" onClick={() => setContinueAdding(false)} disabled={saving} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving...' : <><Check className="h-4 w-4" />Save User</>}</button></div></form></div>}
  </div>;
}
