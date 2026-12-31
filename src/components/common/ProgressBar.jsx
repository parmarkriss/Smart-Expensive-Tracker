// Reusable progress bar for budgets with automatic warning colors
export default function ProgressBar({ percentage = 0, height = 'h-2.5' }) {
  // Clamp bar width visually between 0% and 100%
  const clampedWidth = Math.min(Math.max(Number(percentage) || 0, 0), 100);

  let barColor = 'bg-emerald-500';
  if (percentage >= 100) {
    barColor = 'bg-rose-500';
  } else if (percentage >= 80) {
    barColor = 'bg-amber-500';
  }

  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${height}`}>
      <div
        className={`${height} rounded-full transition-all duration-300 ${barColor}`}
        style={{ width: `${clampedWidth}%` }}
      />
    </div>
  );
}
