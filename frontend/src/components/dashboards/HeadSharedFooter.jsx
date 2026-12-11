export default function HeadSharedFooter({ department }) {
  return (
    <footer className="border-t border-blue-200 bg-[#edf5ff] px-5 py-6 text-xs text-slate-600 lg:px-8">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b5cc8] text-[10px] font-black tracking-wide text-white shadow-sm shadow-blue-200">
                BDU
              </span>
              <div>
                <p className="font-extrabold leading-tight text-[#0b3c8c]">
                  BDU Smart Store
                </p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-blue-700/80">
                  Head workspace
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-sm text-[11px] leading-relaxed text-slate-600">
              Department-scoped approvals with a complete, accountable audit trail.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 md:min-w-[380px] md:max-w-[480px]">
            <div className="rounded-xl border border-blue-100 bg-white px-3.5 py-3 shadow-sm shadow-blue-100/80">
              <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-blue-700/75">
                System status
              </p>
              <p className="mt-1.5 inline-flex items-center gap-2 font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_theme(colors.emerald.100)]" />
                Workflow online
              </p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-white px-3.5 py-3 shadow-sm shadow-blue-100/80">
              <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-blue-700/75">
                Authorized scope
              </p>
              <p className="mt-1.5 truncate font-semibold text-slate-700" title={department || "Department unavailable"}>
                {department || "Department unavailable"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-1.5 border-t border-blue-200 pt-3 text-[10px] sm:flex-row sm:items-center sm:justify-between">
          <span className="text-slate-600">© {new Date().getFullYear()} Bahir Dar University</span>
          <span className="font-medium text-blue-700/80">Smart Store Management System</span>
        </div>
      </div>
    </footer>
  );
}
