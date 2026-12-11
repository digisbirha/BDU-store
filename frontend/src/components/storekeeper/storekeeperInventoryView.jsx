import { useState, useMemo } from 'react';
import { 
  Boxes, 
  Search, 
  Filter, 
  MapPin, 
  AlertTriangle, 
  Edit2, 
  Check, 
  X, 
  Layers
} from 'lucide-react';

const CATEGORIES = ['All', 'Electronics', 'Stationery', 'Chemicals', 'Hardware', 'Furniture'];

export default function StorekeeperInventoryView({ initialItems = [], onUpdateStock }) {
  const [items, setItems] = useState(initialItems);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'shelfMap'
  const [editingItemId, setEditingItemId] = useState(null);
  const [editQty, setEditQty] = useState(0);

  // Filtered Inventory List
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            item.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            item.location.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [items, searchTerm, categoryFilter]);

  // Low Stock & Reorder Diagnostic
  const lowStockItems = useMemo(() => {
    return items.filter((item) => item.availableQuantity <= item.minReorderLevel);
  }, [items]);

  // Group items by shelf location zone (e.g., A1, B2) for spatial mapping
  const shelfMap = useMemo(() => {
    const zones = {};
    items.forEach((item) => {
      const zoneKey = item.location ? item.location.split('-')[0].toUpperCase() : 'UNASSIGNED';
      if (!zones[zoneKey]) zones[zoneKey] = [];
      zones[zoneKey].push(item);
    });
    return zones;
  }, [items]);

  const handleStartEdit = (item) => {
    setEditingItemId(item._id);
    setEditQty(item.availableQuantity);
  };

  const handleSaveStock = (itemId) => {
    setItems((prev) =>
      prev.map((it) => (it._id === itemId ? { ...it, availableQuantity: Number(editQty) } : it))
    );
    if (onUpdateStock) onUpdateStock(itemId, Number(editQty));
    setEditingItemId(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Tab Navigation */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <Boxes className="w-4 h-4" />
            <span>BDU Central Storehouse</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Inventory & Shelf Location Operations
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage physical stock levels, map aisle shelf locations, and address critical reorder alerts.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setActiveTab('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'list'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Stock Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('shelfMap')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'shelfMap'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Shelf Map</span>
          </button>
        </div>
      </div>

      {/* Reorder Alerts Banner */}
      {lowStockItems.length > 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 dark:text-amber-200 text-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold">{lowStockItems.length} SKUs below minimum reorder threshold</span>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                Immediate stock replenishment recommended for items at or below reorder levels.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setSearchTerm('');
              setCategoryFilter('All');
              setActiveTab('list');
            }}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-xl shadow-sm self-start sm:self-auto transition-colors"
          >
            Review Restock List
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === 'list' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          
          {/* Controls Bar */}
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search items by name, SKU, or shelf code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-transparent text-slate-700 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

          </div>

          {/* Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-6">Item SKU & Title</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Shelf Location</th>
                  <th className="py-3.5 px-6">Available Stock</th>
                  <th className="py-3.5 px-6">Min. Threshold</th>
                  <th className="py-3.5 px-6 text-right">Quick Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No inventory items found matching filter parameters.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const isLow = item.availableQuantity <= item.minReorderLevel;
                    return (
                      <tr key={item._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        
                        {/* Name & SKU */}
                        <td className="py-4 px-6">
                          <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">{item.sku || 'SKU-UNASSIGNED'}</div>
                        </td>

                        {/* Category */}
                        <td className="py-4 px-6 text-slate-600 dark:text-slate-300 font-medium">
                          {item.category}
                        </td>

                        {/* Location */}
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            <MapPin className="w-3 h-3 text-blue-500" />
                            {item.location}
                          </span>
                        </td>

                        {/* Available Quantity */}
                        <td className="py-4 px-6">
                          {editingItemId === item._id ? (
                            <input
                              type="number"
                              value={editQty}
                              onChange={(e) => setEditQty(e.target.value)}
                              className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-blue-500 rounded-lg text-sm font-bold focus:outline-none"
                            />
                          ) : (
                            <span className={`font-extrabold ${isLow ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
                              {item.availableQuantity} <span className="text-xs font-normal text-slate-400">{item.unit || 'pcs'}</span>
                            </span>
                          )}
                        </td>

                        {/* Reorder Level */}
                        <td className="py-4 px-6 text-slate-500 dark:text-slate-400 font-medium">
                          {item.minReorderLevel} {item.unit || 'pcs'}
                        </td>

                        {/* Inline Actions */}
                        <td className="py-4 px-6 text-right">
                          {editingItemId === item._id ? (
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleSaveStock(item._id)}
                                className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                                title="Save Stock"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingItemId(null)}
                                className="p-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-300 transition-colors"
                                title="Cancel"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleStartEdit(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Update</span>
                            </button>
                          )}
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>
      ) : (
        /* Spatial Shelf Map View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.keys(shelfMap).map((zone) => (
            <div key={zone} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 font-bold rounded-lg flex items-center justify-center text-sm">
                    {zone}
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white">Aisle Zone {zone}</h3>
                </div>
                <span className="text-xs text-slate-400 font-semibold">{shelfMap[zone].length} Items</span>
              </div>

              <div className="space-y-3">
                {shelfMap[zone].map((item) => {
                  const isLow = item.availableQuantity <= item.minReorderLevel;
                  return (
                    <div 
                      key={item._id}
                      className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/60 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">Bin: {item.location}</div>
                      </div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                        isLow ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}>
                        {item.availableQuantity} {item.unit}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}