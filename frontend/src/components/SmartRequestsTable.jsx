import { useState, useMemo } from 'react';
import { Search, Filter, Sparkles, ArrowUpDown } from 'lucide-react';
import SmartStatusChip from './SmartStatusChip';

export default function SmartRequestsTable({ requests = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'

  // Smart Memoized Filtering and Sorting (Prevents re-renders)
  const filteredRequests = useMemo(() => {
    return requests
      .filter((req) => {
        const matchesSearch = 
          req.requestId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          req.requestTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
          req.department.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = selectedStatus === 'All' || req.status === selectedStatus;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
  }, [requests, searchTerm, selectedStatus, sortOrder]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      
      {/* SMART FILTERING BAR */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap gap-3 items-center justify-between">
        
        {/* Instant Search Input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Smart Search by Request ID, Title, or Dept..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#004d25] outline-none transition-all"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Assigned">Assigned</option>
              <option value="Issued">Issued</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="flex items-center gap-1 bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
            <tr>
              <th className="p-4">Request ID</th>
              <th className="p-4">Title & AI Summary</th>
              <th className="p-4">Department</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRequests.length > 0 ? (
              filteredRequests.map((req) => (
                <tr key={req._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-4 font-bold text-[#004d25]">{req.requestId}</td>
                  <td className="p-4 max-w-xs">
                    <p className="font-semibold text-slate-800">{req.requestTitle}</p>
                    {req.aiSummary && (
                      <p className="mt-1 text-[11px] text-emerald-800 bg-emerald-50/80 border border-emerald-100 p-1.5 rounded-lg flex items-start gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{req.aiSummary}</span>
                      </p>
                    )}
                  </td>
                  <td className="p-4 font-medium text-slate-600">{req.department}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      req.priority === 'High' 
                        ? 'bg-rose-100 text-rose-700' 
                        : req.priority === 'Medium' 
                        ? 'bg-amber-100 text-amber-700' 
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {req.priority}
                    </span>
                  </td>
                  <td className="p-4">
                    <SmartStatusChip status={req.status} />
                  </td>
                  <td className="p-4 text-right">
                    <button className="px-3 py-1.5 border border-[#004d25] text-[#004d25] hover:bg-[#004d25] hover:text-white rounded-lg text-xs font-semibold transition-colors">
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-400 font-medium">
                  No requests matching your smart filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}