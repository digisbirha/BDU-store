import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Eye,
  KeyRound,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";
import userService from "../../services/userService";
import { PERMISSIONS, ROLE_PERMISSIONS } from "../../../../shared/rolePermissions.js";

const roles = [
  ["Admin", "Users, roles, and permissions governance", "admin"],
  ["Property Administrator", "Property accountability and request assignment", "property_admin"],
  ["Head (Approver)", "Department request approval", "head"],
  ["Clerk", "Request processing and transaction records", "clerk"],
  ["Storekeeper", "Physical issue and asset assignment", "storekeeper"],
  ["Requester / Employee", "Creates requests and receives assigned assets", "requester"],
];

const permissionGroupDefinitions = [
  ["Request workflow", ["request"], "Request creation, review, approval, and assignment.", ShoppingCart, "text-blue-600", "bg-blue-50"],
  ["Inventory and assets", ["inventory", "asset"], "Inventory control, physical issue, and asset management.", ShieldCheck, "text-emerald-600", "bg-emerald-50"],
  ["Users and access", ["user", "department", "role", "permission"], "Account, department, role, and permission governance.", Users, "text-violet-600", "bg-violet-50"],
  ["Reports and settings", ["report", "settings"], "Reporting access and system configuration.", KeyRound, "text-amber-600", "bg-amber-50"],
  ["Operations and security", ["transaction", "document", "audit", "backup"], "Operational records, audit history, and recovery.", ShieldCheck, "text-cyan-600", "bg-cyan-50"],
].map(([name, prefixes, description, Icon, tone, background]) => [
  name,
  PERMISSIONS.filter((permission) => prefixes.includes(permission.split(".")[0])).length,
  description,
  Icon,
  tone,
  background,
]);

const permissionsForUser = (user, role) => {
  const allowed = ROLE_PERMISSIONS[role] || [];
  return Array.isArray(user?.permissions)
    ? user.permissions.filter((permission) => allowed.includes(permission))
    : [...allowed];
};
const permissionLabel = (permission) => permission.replace(/_/g, " ").replace(".", " / ");

function Metric({ label, value, detail, Icon, tone, background }) {
  return (
    <div className="flex min-h-[104px] items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div>
        <p className={`text-xs font-bold ${tone}`}>{label}</p>
        <strong className="mt-1 block text-2xl text-slate-900">{value}</strong>
        <p className="mt-1 text-[10px] font-medium text-slate-500">{detail}</p>
      </div>
      <span className={`rounded-xl p-3.5 ${background}`}><Icon className={`h-7 w-7 ${tone}`} /></span>
    </div>
  );
}

export default function RolesPermissionsView() {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [userSummary, setUserSummary] = useState({ total: 0, active: 0 });
  const [noticeType, setNoticeType] = useState("error");
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await userService.list({ page: 1, limit: 100 });
      const loadedUsers = Array.isArray(response.data?.data) ? response.data.data : [];
      setUsers(loadedUsers);
      setUserSummary({
        total: response.data?.summary?.total ?? response.data?.pagination?.total ?? loadedUsers.length,
        active: response.data?.summary?.active ?? loadedUsers.filter((user) => user.status === "active" && user.isActive).length,
      });
      setNotice("");
      return true;
    } catch (error) {
      setNotice(error.response?.data?.message || "Unable to load role assignments.");
      setNoticeType("error");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadUsers(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);
  const openRole = (roleData, mode = "edit") => {
    const roleUsers = users.filter((user) => user.role === roleData[2]);
    const user = roleUsers[0];
    setSelectedRole(roleData);
    setReadOnly(mode === "view");
    setSelectedUserId(user?._id || "");
    setSelectedPermissions(permissionsForUser(user, roleData[2]));
    setNotice("");
  };
  const selectedUser = users.find((user) => user._id === selectedUserId);
  const availablePermissions = selectedRole
    ? ROLE_PERMISSIONS[selectedRole[2]] || []
    : [];
  const customPermissionUsers = users.filter((user) => {
    if (!Array.isArray(user.permissions)) return false;
    const defaults = ROLE_PERMISSIONS[user.role] || [];
    const assigned = permissionsForUser(user, user.role);
    return assigned.length !== defaults.length || defaults.some((permission) => !assigned.includes(permission));
  }).length;
  const roleUserCount = (role) => users.filter((user) => user.role === role).length;
  const savePermissions = async () => {
    if (!selectedUser || readOnly) return;
    setSaving(true);
    setNotice("");
    try {
      await userService.updateAccess(selectedUser._id, { name: selectedUser.name, email: selectedUser.email, employeeId: selectedUser.employeeId, role: selectedUser.role, department: selectedUser.department, permissions: selectedPermissions });
      if (await loadUsers()) {
        setNotice(`Permissions saved for ${selectedUser.name}.`);
        setNoticeType("success");
      }
    } catch (error) {
      setNotice(error.response?.data?.message || "Permissions could not be saved.");
      setNoticeType("error");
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
          <button type="button" onClick={() => void loadUsers()} disabled={loading} className="flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh access
          </button>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="System roles" value={roles.length} detail="Canonical role definitions" Icon={Users} tone="text-blue-600" background="bg-blue-50" />
          <Metric label="Available permissions" value={PERMISSIONS.length} detail="Enforced by the API" Icon={KeyRound} tone="text-emerald-600" background="bg-emerald-50" />
          <Metric label="Active users" value={loading ? "..." : userSummary.active} detail={`${userSummary.total} total accounts`} Icon={Users} tone="text-purple-600" background="bg-purple-50" />
          <Metric label="Custom access profiles" value={loading ? "..." : customPermissionUsers} detail="Overrides in loaded accounts" Icon={ShieldCheck} tone="text-amber-600" background="bg-amber-50" />
        </section>
        {notice && <div role={noticeType === "success" ? "status" : "alert"} className={`rounded-lg border px-4 py-3 text-xs font-semibold ${noticeType === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{notice}</div>}

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><Users className="h-5 w-5 text-blue-600" /> Roles List</h2>
            <div className="flex items-center gap-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input aria-label="Search roles" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roles..." className="h-10 w-56 rounded-md border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              {search && <button type="button" onClick={() => setSearch("")} className="flex h-10 items-center gap-1 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><X className="h-4 w-4" />Clear search</button>}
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
                    <td className="px-5 py-3.5"><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">Configured</span></td>
                    <td className="px-5 py-3.5"><div className="flex items-center gap-3"><span className="text-xs font-semibold text-slate-500">{roleUserCount(role)} loaded users</span><button type="button" title={`Edit ${name} access`} aria-label={`Edit ${name} access`} onClick={() => openRole([name, description, role], "edit")} className="rounded-md border border-blue-200 p-2 text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><Pencil className="h-4 w-4" /></button><button type="button" title={`View ${name} access`} aria-label={`View ${name} access`} onClick={() => openRole([name, description, role], "view")} className="rounded-md border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><Eye className="h-4 w-4" /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-5 py-3 text-sm text-slate-600">Showing {filteredRoles.length} of {roles.length} system roles</div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-blue-50/50 p-5 shadow-sm"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><ShieldCheck className="h-5 w-5 text-blue-600" /> Permission Overview</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{permissionGroupDefinitions.map(([name, count, description, Icon, tone, background]) => <div key={name} className="rounded-lg border border-slate-100 bg-white p-4"><span className={`mb-3 inline-flex rounded-lg p-2 ${background}`}><Icon className={`h-5 w-5 ${tone}`} /></span><h3 className="text-xs font-bold text-slate-800">{name}</h3><p className={`mt-1 text-xs font-bold ${tone}`}>{count} Permissions</p><p className="mt-1 text-[10px] text-slate-500">{description}</p></div>)}</div></section>
      </div>

      {selectedRole && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/45 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="role-permission-title" className="max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-blue-700">{readOnly ? "Role access" : "Manage access"}</p>
                <h2 id="role-permission-title" className="mt-1 text-xl font-extrabold text-slate-900">{selectedRole[0]}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedRole[1]}</p>
              </div>
              <button type="button" onClick={() => setSelectedRole(null)} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mt-5 block text-sm font-semibold text-slate-700">
              User account
              <select
                value={selectedUserId}
                onChange={(event) => {
                  const user = users.find((entry) => entry._id === event.target.value);
                  setSelectedUserId(event.target.value);
                  setSelectedPermissions(permissionsForUser(user, selectedRole[2]));
                }}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="">{users.some((user) => user.role === selectedRole[2]) ? "Select an account" : "No accounts use this role"}</option>
                {users.filter((user) => user.role === selectedRole[2]).map((user) => (
                  <option key={user._id} value={user._id}>{user.name} ({user.email})</option>
                ))}
              </select>
            </label>
            <p className="mt-2 text-xs text-slate-500">Permission changes apply only to the selected account, not to every user with this role.</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-800">User permissions</p>
                <p className="mt-1 text-xs text-slate-500">Only permissions allowed for this role can be assigned.</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">{selectedPermissions.length} of {availablePermissions.length} enabled</span>
            </div>
            <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
              {availablePermissions.map((permission) => (
                <label key={permission} className={`flex min-h-10 items-center gap-2 rounded-md px-2 text-sm ${readOnly ? "text-slate-600" : "text-slate-700 hover:bg-slate-50"}`}>
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(permission)}
                    onChange={(event) => setSelectedPermissions((current) => event.target.checked ? [...new Set([...current, permission])] : current.filter((value) => value !== permission))}
                    disabled={!selectedUserId || readOnly}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  {permissionLabel(permission)}
                </label>
              ))}
            </div>
            {!readOnly && selectedUserId && (
              <button type="button" onClick={() => setSelectedPermissions([...availablePermissions])} className="mt-3 text-xs font-bold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:underline">
                Restore role defaults
              </button>
            )}
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setSelectedRole(null)} className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                {readOnly ? "Close" : "Cancel"}
              </button>
              {readOnly && selectedUserId && (
                <button type="button" onClick={() => setReadOnly(false)} className="flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
                  <Pencil className="h-4 w-4" aria-hidden="true" />Edit permissions
                </button>
              )}
              {!readOnly && (
                <button type="button" onClick={() => void savePermissions()} disabled={!selectedUserId || saving} className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                  {saving ? "Saving..." : "Save permissions"}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
