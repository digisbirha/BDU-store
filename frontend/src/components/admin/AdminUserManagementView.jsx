import { useCallback, useEffect, useState } from 'react';
import { Check, Edit3, Filter, Plus, Search, Shield, UserRound, Users, X } from 'lucide-react';
import userService from '../../services/userService';
import { DEPARTMENTS } from '../../utils/constants';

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

const statusOf = (user) => user.status || (user.isActive ? 'active' : 'suspended');
const apiErrorMessage = (error, fallback) => error.response?.data?.message || error.response?.data?.error || (error.response ? `Request failed with status ${error.response.status}.` : 'The server could not be reached. Make sure the BDU Smart Store API is running.') || fallback;
const responsePayload = (response) => response?.data && typeof response.data === 'object' ? response.data : {};
const responseData = (response) => {
  const payload = responsePayload(response);
  return Array.isArray(payload) ? payload : Array.isArray(payload.data) ? payload.data : [];
};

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
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [continueAdding, setContinueAdding] = useState(false);
  const pageSize = 10;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await userService.list({ search: query || undefined, role: roleFilter === 'All' ? undefined : roleFilter, status: statusFilter === 'All' ? undefined : statusFilter, department: departmentFilter === 'All' ? undefined : departmentFilter, page, limit: pageSize });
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
  }, [query, roleFilter, statusFilter, departmentFilter, page]);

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

  const updateStatus = async (user) => {
    try {
      await userService.updateStatus(user._id, statusOf(user) === 'active' ? 'suspended' : 'active');
      await loadUsers();
    } catch (error) {
      setNotice(apiErrorMessage(error, 'The account status could not be updated.'));
    }
  };

  const filteredUsers = users;
  const visibleUsers = filteredUsers;
  const changeFilter = (setter) => (event) => { setter(event.target.value); setPage(1); };
  const activeCount = summary.active;
  const pendingCount = summary.pending;
  const suspendedCount = summary.suspended;
  const pageCount = Math.max(1, pagination.pages || Math.ceil(pagination.total / pageSize) || 1);

  return <div className="min-h-full space-y-6 bg-[linear-gradient(135deg,#f7fbff_0%,#eef7ff_55%,#f7faf9_100%)] p-6 lg:p-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">System Administration</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">User Management</h2><p className="mt-2 text-sm text-slate-600">Manage BDU Smart Store accounts, roles, departments, and authorization status.</p></div><button type="button" onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" />Add User</button></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Total Users" value={loading ? '...' : users.length} icon={Users} tone="text-blue-600" /><SummaryCard label="Active Users" value={loading ? '...' : activeCount} icon={UserRound} tone="text-emerald-600" /><SummaryCard label="Pending Approval" value={loading ? '...' : pendingCount} icon={Shield} tone="text-amber-600" /><SummaryCard label="Suspended Users" value={loading ? '...' : suspendedCount} icon={Shield} tone="text-rose-600" /></section>
    {notice && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{notice}</div>}
    {successMessage && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{successMessage}</div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center gap-3"><div className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search name, email, employee ID or department" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-400" /></div><select value={roleFilter} onChange={changeFilter(setRoleFilter)} className="rounded-xl border border-slate-200 px-3 py-3 text-xs"><option value="All">All roles</option>{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select value={statusFilter} onChange={changeFilter(setStatusFilter)} className="rounded-xl border border-slate-200 px-3 py-3 text-xs"><option value="All">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="rejected">Rejected</option></select><select value={departmentFilter} onChange={changeFilter(setDepartmentFilter)} className="rounded-xl border border-slate-200 px-3 py-3 text-xs"><option value="All">All departments</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select><button type="button" onClick={() => void loadUsers()} className="flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-3 text-xs font-bold text-blue-700 hover:bg-blue-50"><Filter className="h-4 w-4" />Refresh</button></div></section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-xs"><thead className="border-b border-slate-100 bg-slate-50 text-slate-500"><tr>{['#', 'Employee', 'Employee ID', 'Email', 'Role', 'Department', 'Status', 'Last Login', 'Actions'].map((heading) => <th key={heading} className="px-4 py-4 font-bold uppercase tracking-wide">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="9" className="px-4 py-12 text-center text-slate-500">Loading user accounts...</td></tr> : visibleUsers.length === 0 ? <tr><td colSpan="9" className="px-4 py-12 text-center text-slate-500">No users match the selected filters.</td></tr> : visibleUsers.map((user, index) => { const status = statusOf(user); return <tr key={user._id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-4 text-slate-500">{(page - 1) * pageSize + index + 1}</td><td className="px-4 py-4 font-bold text-slate-800"><span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-700">{user.name?.charAt(0)?.toUpperCase()}</span>{user.name}</td><td className="px-4 py-4 text-slate-600">{user.employeeId || 'Not assigned'}</td><td className="px-4 py-4 text-slate-600">{user.email}</td><td className="px-4 py-4"><span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">{roles.find(([value]) => value === user.role)?.[1] || user.role}</span></td><td className="px-4 py-4 text-slate-600">{user.department || 'Unassigned'}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 font-bold ${status === 'active' ? 'bg-emerald-100 text-emerald-700' : status === 'pending' ? 'bg-amber-100 text-amber-700' : status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700'}`}>{status}</span></td><td className="px-4 py-4 text-slate-600">{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Not recorded'}</td><td className="px-4 py-4"><div className="flex gap-2"><button type="button" onClick={() => openEdit(user)} aria-label={`Edit ${user.name}`} className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"><Edit3 className="h-4 w-4" /></button>{status !== 'pending' && <button type="button" onClick={() => void updateStatus(user)} aria-label={`${status === 'active' ? 'Suspend' : 'Activate'} ${user.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">{status === 'active' ? 'Suspend' : 'Activate'}</button>}</div></td></tr>; })}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-100 px-4 py-4 text-xs text-slate-500"><span>Showing {filteredUsers.length ? (page - 1) * pageSize + 1 : 0} to {Math.min(page * pageSize, filteredUsers.length)} of {filteredUsers.length} users</span><div className="flex items-center gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">Previous</button><span className="font-bold">Page {page} of {pageCount}</span><button type="button" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">Next</button></div></div></section>
    {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><form onSubmit={saveUser} className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h3 className="text-xl font-black text-slate-900">{modal === 'add' ? 'Add User Account' : 'Edit User Access'}</h3><p className="mt-1 text-xs text-slate-500">{modal === 'add' ? 'Create an active account for a BDU employee. The employee can sign in separately with this email and password.' : 'Update the user role and department assignment.'}</p></div><button type="button" onClick={closeModal} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">Full name<input required value={form.name} onChange={updateForm('name')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><label className="text-xs font-bold text-slate-700">Email<input required type="email" value={form.email} onChange={updateForm('email')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><label className="text-xs font-bold text-slate-700">Employee ID<input required value={form.employeeId} onChange={updateForm('employeeId')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>{modal === 'add' && <label className="text-xs font-bold text-slate-700">Temporary password<input required minLength="8" type="password" value={form.password} onChange={updateForm('password')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>}<label className="text-xs font-bold text-slate-700">Role<select value={form.role} onChange={updateForm('role')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-xs font-bold text-slate-700">Department<select required value={form.department} onChange={updateForm('department')} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="">Select department</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></label></div><div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" onClick={closeModal} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700">Cancel</button>{modal === 'add' && <button type="submit" onClick={() => setContinueAdding(true)} disabled={saving} className="flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-2.5 text-sm font-bold text-blue-700 disabled:opacity-50">{saving ? 'Saving...' : <><Plus className="h-4 w-4" />Save &amp; Add Another</>}</button>}<button type="submit" onClick={() => setContinueAdding(false)} disabled={saving} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving...' : <><Check className="h-4 w-4" />Save User</>}</button></div></form></div>}
  </div>;
}
