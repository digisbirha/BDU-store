
export default function MetricCard({ title, count, subtitle, icon: Icon, iconBg, trend, trendType }) {
  return (
    <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
        <h3 className="text-2xl font-extrabold text-slate-800 mt-1">{count}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
        {trend && (
          <p className={`text-xs font-semibold mt-1 ${trendType === 'down' ? 'text-red-500' : 'text-emerald-600'}`}>
            {trendType === 'down' ? '↓' : '↑'} {trend}
          </p>
        )}
      </div>
      <div className={`p-3.5 rounded-2xl ${iconBg}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
}