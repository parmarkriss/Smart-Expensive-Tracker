// Reusable summary card used on Dashboard and Analytics pages
export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default',
}) {
  // Choose icon and value accent colors based on the card type
  const styles = {
    default: {
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
      valueText: 'text-slate-900 dark:text-white',
    },
    income: {
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
      valueText: 'text-emerald-600 dark:text-emerald-400',
    },
    expense: {
      iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
      valueText: 'text-rose-600 dark:text-rose-400',
    },
    savings: {
      iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
      valueText: 'text-slate-900 dark:text-white',
    },
    warning: {
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
      valueText: 'text-amber-600 dark:text-amber-400',
    },
  };

  const chosen = styles[variant] || styles.default;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className={`mt-2 truncate text-2xl font-bold tabular-nums ${chosen.valueText}`}>
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${chosen.iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
