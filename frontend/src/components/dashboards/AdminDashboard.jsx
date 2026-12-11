import { useState, useMemo } from 'react';
import { Users, UserPlus, ShieldAlert, Activity, Search, ShieldCheck, Filter } from 'lucide-react';

export default function AdminDashboard({ users = [], auditLogs = [], onAddUser, onToggleUserStatus }) {
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'logs'
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  // Smart User Role Counts Analytics
  const roleMetrics = useMemo(() => {
    return users.reduce(
      (acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      },
      { Requester: 0, Admin: 0, Storekeeper: 0, 'Property Administrator': 0, 'Head (Approver)': 0, Clerk: 0 }
    );
  }, [users]);

  // Smart Filtered Users List
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.department?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = roleFilter === 'All' || u.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* PAGE HEADER & TOP METRICS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">System Administration Hub</h2>
          <p className="text-xs text-slate-500">Manage user accounts, RBAC permissions, and review system audit trails</p>
        </div>
        <button
          onClick={onAddUser}
          className="flex items-center gap-2 bg-[#004d25] hover:bg-[#00381a] text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm"
        >
          <UserPlus className="w-4 h-4" /> Provision New User
        </button>
      </div>

      {/* METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 font-medium">Total Accounts</span>
            <Users className="w-4 h-4 text-[#004d25]" />
          </div>
          <h4 className="text-xl font-bold text-slate-800">{users.length}</h4>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 font-medium">Active Requesters</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <h4 className="text-xl font-bold text-emerald-700">{roleMetrics.Requester || 0}</h4>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 font-medium">Store Operations</span>
            <Activity className="w-4 h-4 text-purple-600" />
          </div>
          <h4 className="text-xl font-bold text-purple-700">
            {(roleMetrics.Storekeeper || 0) + (roleMetrics.Clerk || 0)} Staff
          </h4>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 font-medium">Approvers & Admins</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <h4 className="text-xl font-bold text-amber-700">
            {(roleMetrics['Head (Approver)'] || 0) + (roleMetrics.Admin || 0)}
          </h4>
        </div>
      </div>

      {/* TAB SWITCHER & USER TABLE CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* TAB CONTROLS & FILTER BAR */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('users')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'users'
                  ? 'bg-[#004d25] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              User Accounts
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'logs'
                  ? 'bg-[#004d25] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              System Audit Logs
            </button>
          </div>

          {activeTab === 'users' && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user, email, dept..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#004d25] outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="All">All Roles</option>
                  <option value="Requester">Requester</option>
                  <option value="Admin">Admin</option>
                  <option value="Storekeeper">Storekeeper</option>
                  <option value="Property Administrator">Property Administrator</option>
                  <option value="Head (Approver)">Head (Approver)</option>
                  <option value="Clerk">Clerk</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* TAB CONTENT: USERS LIST */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4">
                        <p className="font-bold text-slate-800">{u.name}</p>
                        <p className="text-[11px] text-slate-400">{u.email}</p>
                      </td>
                      <td className="p-4 font-medium text-slate-600">{u.department || 'N/A'}</td>
                      <td className="p-4">
                        <span className="bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-lg text-[11px]">
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {u.status || 'Active'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => onToggleUserStatus(u._id)}
                          className="px-3 py-1.5 border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-semibold text-slate-600 transition-colors"
                        >
                          {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-slate-400 font-medium">
                      No accounts found matching search filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB CONTENT: AUDIT LOGS */}
        {activeTab === 'logs' && (
          <div className="p-4 space-y-3">
            {auditLogs.length > 0 ? (
              auditLogs.map((log, index) => (
                <div key={index} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-[#004d25]">{log.action}</span>
                    <p className="text-slate-600 text-[11px] mt-0.5">{log.details || 'User state update'}</p>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Time unavailable'}
                  </span>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs font-medium">
                No recorded system audit activity available.
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}