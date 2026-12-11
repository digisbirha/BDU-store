import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";
import userService from "../../services/userService";

const roles = [
  ["Admin", "Users, roles, and permissions governance", "admin"],
  ["Property Administrator", "Property accountability and request assignment", "property_admin"],
  ["Head (Approver)", "Department request approval", "head"],
  ["Clerk", "Request processing and transaction records", "clerk"],
  ["Storekeeper", "Physical issue and asset assignment", "storekeeper"],
  ["Requester / Employee", "Creates requests and receives assigned assets", "requester"],
];

const permissionGroups = [
  ["User Management", 8, "Manage users and roles", Users, "text-blue-600", "bg-blue-50"],
  ["Inventory Management", 10, "Manage stock and items", ShieldCheck, "text-emerald-600", "bg-emerald-50"],
  ["Procurement", 7, "Handle purchase requests", ShoppingCart, "text-purple-600", "bg-purple-50"],
  ["Sales & POS", 6, "Process sales transactions", KeyRound, "text-amber-600", "bg-amber-50"],
  ["Reports & Analytics", 6, "View system reports", ShieldCheck, "text-emerald-600", "bg-emerald-50"],
];
const permissions = [
  "request.create", "request.view", "request.view_own", "request.view_department", "request.approve", "request.authorize", "request.assign", "request.verify", "request.reject", "request.cancel_own",
  "inventory.view", "inventory.manage", "inventory.update", "inventory.issue", "asset.manage", "asset.issue", "transaction.record", "document.manage", "report.view", "report.view_department", "user.manage", "user.view_department", "role.manage", "permission.manage", "settings.manage", "audit.view",
];

function Metric({ label, value, change, Icon, tone, background }) {
  return (
    <div className="flex min-h-[104px] items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div>
        <p className={`text-xs font-bold ${tone}`}>{label}</p>
        <strong className="mt-1 block text-2xl text-slate-900">{value}</strong>
        <p className="mt-1 text-[10px] font-semibold text-emerald-600">↑ {change} this month</p>
      </div>
      <span className={`rounded-xl p-3.5 ${background}`}><Icon className={`h-7 w-7 ${tone}`} /></span>
    </div>
  );
}

export default function RolesPermissionsView() {
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [saving, setSaving] = useState(false);
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await userService.list({ page: 1, limit: 100 });
      setUsers(Array.isArray(response.data?.data) ? response.data.data : []);
      setNotice("");
    } catch (error) {
      setNotice(error.response?.data?.message || "Unable to load role assignments.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadUsers(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);
  const openRole = (roleData) => {
    const roleUsers = users.filter((user) => user.role === roleData[2]);
    const user = roleUsers[0];
    setSelectedRole(roleData);
    setSelectedUserId(user?._id || "");
    setSelectedPermissions(user?.permissions || []);
  };
  const selectedUser = users.find((user) => user._id === selectedUserId);
  const roleUserCount = (role) => users.filter((user) => user.role === role).length;
  const savePermissions = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await userService.updateAccess(selectedUser._id, { name: selectedUser.name, email: selectedUser.email, employeeId: selectedUser.employeeId, role: selectedUser.role, department: selectedUser.department, permissions: selectedPermissions });
      setNotice(`Permissions saved for ${selectedUser.name}.`);
      await loadUsers();
    } catch (error) {
      setNotice(error.response?.data?.message || "Permissions could not be saved.");
    } finally {
      setSaving(false);
    }
  };
  const filteredRoles = useMemo(
    () => roles.filter(([name, description]) => `${name} ${description}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] px-6 py-6 xl:px-8">
      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
              <span>Dashboard</span><span>›</span><span className="text-blue-700">Roles &amp; Permissions</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Roles &amp; Permissions</h1>
            <p className="mt-1 text-sm text-slate-500">Manage system roles and assign permissions to control access.</p>
          </div>
          <button type="button" onClick={() => void loadUsers()} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Refresh Access
          </button>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Total Roles" value={roles.length} change="Configured" Icon={Users} tone="text-blue-600" background="bg-blue-50" />
          <Metric label="Total Permissions" value={permissions.length} change="Available" Icon={KeyRound} tone="text-emerald-600" background="bg-emerald-50" />
          <Metric label="Active Users" value={loading ? "..." : users.filter((user) => user.status === "active" && user.isActive).length} change="Live" Icon={Users} tone="text-purple-600" background="bg-purple-50" />
          <Metric label="System Security" value="High" change={notice ? "Attention" : "Healthy"} Icon={ShieldCheck} tone="text-amber-600" background="bg-amber-50" />
        </section>
        {notice && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">{notice}</div>}

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><Users className="h-5 w-5 text-blue-600" /> Roles List</h2>
            <div className="flex items-center gap-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roles..." className="h-9 w-56 rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <button type="button" onClick={() => setFilterOpen((value) => !value)} className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:border-blue-400"><Search className="h-4 w-4 text-blue-600" /> Filter</button>
              {filterOpen && <button type="button" onClick={() => { setSearch(""); setFilterOpen(false); }} className="flex items-center gap-1 text-xs text-blue-600"><X className="h-3 w-3" /> Clear</button>}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-700"><tr>{["#", "Role Name", "Description", "Canonical Role", "Status", "Actions"].map((heading) => <th key={heading} className="px-5 py-3">{heading}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoles.map(([name, description, role], index) => (
                  <tr key={name} className="hover:bg-blue-50/30">
                    <td className="px-5 py-3.5 font-semibold text-slate-600">{index + 1}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-800">{name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{description}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-700">{role}</td>
                    <td className="px-5 py-3.5"><span className="rounded-md bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-700">Active</span></td>
                    <td className="px-5 py-3.5"><div className="flex items-center gap-3"><span className="text-[11px] font-semibold text-slate-500">{roleUserCount(role)} users</span><button type="button" aria-label={`Edit ${name}`} onClick={() => openRole([name, description, role])} className="rounded-md border border-blue-200 p-1.5 text-blue-600 hover:bg-blue-50"><Pencil className="h-4 w-4" /></button><button type="button" aria-label={`View ${name}`} onClick={() => openRole([name, description, role])} className="rounded-md border border-indigo-200 p-1.5 text-indigo-600 hover:bg-indigo-50"><Eye className="h-4 w-4" /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-600"><span>Showing 1 to {filteredRoles.length} of {roles.length} entries</span><div className="flex items-center gap-1"><button type="button" className="rounded border px-2 py-1">‹</button><button type="button" className="rounded bg-blue-600 px-2.5 py-1 font-bold text-white">1</button><button type="button" className="rounded border px-2 py-1">›</button></div></div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-blue-50/50 p-5 shadow-sm"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><ShieldCheck className="h-5 w-5 text-blue-600" /> Permission Overview</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{permissionGroups.map(([name, count, description, Icon, tone, background]) => <div key={name} className="rounded-lg border border-slate-100 bg-white p-4"><span className={`mb-3 inline-flex rounded-lg p-2 ${background}`}><Icon className={`h-5 w-5 ${tone}`} /></span><h3 className="text-xs font-bold text-slate-800">{name}</h3><p className={`mt-1 text-xs font-bold ${tone}`}>{count} Permissions</p><p className="mt-1 text-[10px] text-slate-500">{description}</p></div>)}</div></section>
      </div>

      {selectedRole && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/20 p-4"><div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">{selectedRole[0]}</h2><p className="mt-1 text-xs text-slate-500">{selectedRole[1]}</p></div><button type="button" onClick={() => setSelectedRole(null)} aria-label="Close dialog"><X className="h-5 w-5 text-slate-500" /></button></div><label className="mt-5 block text-xs font-bold text-slate-700">User account<select value={selectedUserId} onChange={(event) => { const user = users.find((entry) => entry._id === event.target.value); setSelectedUserId(event.target.value); setSelectedPermissions(user?.permissions || []); }} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm"><option value="">Select a user</option>{users.filter((user) => user.role === selectedRole[2]).map((user) => <option key={user._id} value={user._id}>{user.name} ({user.email})</option>)}</select></label><p className="mt-4 text-xs font-semibold text-slate-600">Permissions for this user</p><div className="mt-2 grid max-h-64 gap-2 overflow-y-auto rounded-md border border-slate-200 p-3 sm:grid-cols-2">{permissions.map((permission) => <label key={permission} className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={selectedPermissions.includes(permission)} onChange={(event) => setSelectedPermissions((current) => event.target.checked ? [...new Set([...current, permission])] : current.filter((value) => value !== permission))} disabled={!selectedUserId} />{permission}</label>)}</div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setSelectedRole(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button><button type="button" onClick={() => void savePermissions()} disabled={!selectedUserId || saving} className="rounded-md bg-blue-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save Permissions"}</button></div></div></div>}
    </div>
  );
}
