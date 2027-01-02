import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

// Short feedback popup displayed in the bottom-right corner
export default function Toast() {
  const { toast, setToast } = useFinance();

  if (!toast) return null;

  let styles =
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/90 dark:text-emerald-200';
  let Icon = CheckCircle2;

  if (toast.type === 'error') {
    styles =
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/90 dark:text-rose-200';
    Icon = AlertCircle;
  } else if (toast.type === 'info') {
    styles =
      'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
    Icon = Info;
  }

  return (
    <div className="fixed right-3 bottom-3 left-3 z-50 sm:right-4 sm:bottom-4 sm:left-auto sm:max-w-sm">
      <div
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur-xs ${styles}`}
        role="status"
      >
        <Icon className="h-5 w-5 shrink-0" />
        <p className="text-sm font-medium">{toast.message}</p>
        <button
          type="button"
          onClick={() => setToast(null)}
          className="ml-1 rounded-md p-1 opacity-70 transition hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
