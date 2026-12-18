import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';

export default function RequesterHeaderClock() {
  const [now, setNow] = useState(() => new Date());
  const { language } = useLanguage();
  const locale = language === 'am' ? 'am-ET' : 'en-ET';
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(now);
  const date = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      aria-label={`${date}, ${time}`}
      className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-white px-1.5 py-1 shadow-sm sm:min-h-12 sm:gap-2 sm:rounded-xl sm:px-2.5 sm:py-1"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-800 sm:h-9 sm:w-9 sm:rounded-lg">
        <Clock3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <time dateTime={now.toISOString()} className="text-xs font-black tabular-nums text-[#164b37] sm:text-sm">
          {time}
        </time>
        <span className="hidden text-[9px] font-semibold text-slate-500 sm:block">{date}</span>
      </span>
    </div>
  );
}
