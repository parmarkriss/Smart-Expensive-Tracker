import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { getTodayDateString } from '../../utils/formatters';
import { validateSavingsForm } from '../../utils/validation';

// Reusable controlled form for:
// - Confirming a suggested savings deposit ("Add to Savings")
// - Manual deposit ("Add Money")
// - Withdrawal ("Withdraw Money")
// - Editing an existing savings record
export default function SavingsForm({
  initialType = 'deposit',
  suggestedAmount = null,
  initialDescription = '',
  defaultDate = getTodayDateString(),
  initialData = null,
  availableBalance = 0,
  totalSavings = 0,
  onSubmit,
  onCancel,
}) {
  const { formatMoney } = useFinance();
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    type: initialData?.type || initialType,
    amount: initialData
      ? String(initialData.amount)
      : suggestedAmount !== null && suggestedAmount > 0
      ? String(suggestedAmount)
      : '',
    date: initialData?.date || defaultDate,
    description:
      initialData?.description ||
      initialDescription ||
      (initialType === 'withdrawal' ? 'Savings withdrawal' : 'Monthly savings deposit'),
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync fields whenever the modal opens with a different mode or record
  useEffect(() => {
    setFormData({
      type: initialData?.type || initialType,
      amount: initialData
        ? String(initialData.amount)
        : suggestedAmount !== null && suggestedAmount > 0
        ? String(suggestedAmount)
        : '',
      date: initialData?.date || defaultDate,
      description:
        initialData?.description ||
        initialDescription ||
        (initialType === 'withdrawal' ? 'Savings withdrawal' : 'Monthly savings deposit'),
    });
    setErrors({});
    setSubmitError('');
    setIsSubmitting(false);
  }, [initialData, initialType, suggestedAmount, initialDescription, defaultDate]);

  // Calculate maximum allowed deposit/withdrawal accurately when editing an existing record
  const oldAmount = initialData ? Number(initialData.amount) : 0;
  const maxDeposit =
    initialData && initialData.type === 'deposit'
      ? Math.max(availableBalance + oldAmount, 0)
      : Math.max(availableBalance, 0);

  const maxWithdrawal =
    initialData && initialData.type === 'withdrawal'
      ? totalSavings + oldAmount
      : initialData && initialData.type === 'deposit'
      ? Math.max(totalSavings - oldAmount, 0)
      : totalSavings;

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setSubmitError('');
  }

  function handleTypeChange(nextType) {
    setFormData((prev) => ({
      ...prev,
      type: nextType,
    }));
    setErrors({});
    setSubmitError('');
  }

  function handleSubmit(event) {
    event.preventDefault();

    // Prevent duplicate deposits/withdrawals from rapid repeated clicks
    if (isSubmitting) return;

    const validationErrors = validateSavingsForm(formData, {
      maxDeposit,
      maxWithdrawal,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    const result = onSubmit(formData);
    if (result && !result.success) {
      setSubmitError(result.message);
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {submitError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Show suggested banner when confirming a smart savings suggestion */}
      {!isEditing && suggestedAmount !== null && suggestedAmount > 0 && formData.type === 'deposit' && (
        <div className="rounded-xl border border-[#5638F5]/20 bg-[#5638F5]/5 px-4 py-3 text-xs text-slate-700 dark:border-purple-400/30 dark:bg-[#5638F5]/15 dark:text-slate-200">
          Recommended savings amount:{' '}
          <strong className="text-[#5638F5] dark:text-purple-300">
            {formatMoney(suggestedAmount)}
          </strong>
          . You can edit this amount before confirming your deposit.
        </div>
      )}

      {/* Type switch */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Transfer type
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleTypeChange('deposit')}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              formData.type === 'deposit'
                ? 'border-[#5638F5] bg-[#5638F5]/8 text-[#5638F5] dark:border-purple-400 dark:bg-[#5638F5]/20 dark:text-purple-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Deposit to Savings
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('withdrawal')}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              formData.type === 'withdrawal'
                ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Withdraw
          </button>
        </div>
      </div>

      {/* Amount & Date */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="sav-amount"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Amount
          </label>
          <input
            id="sav-amount"
            type="number"
            name="amount"
            step="0.01"
            min="0"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.amount
                ? 'border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-200 focus:border-[#5638F5] focus:ring-[#5638F5]/20 dark:border-slate-700'
            }`}
          />
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {formData.type === 'deposit'
              ? `Available this month: ${formatMoney(maxDeposit)}`
              : `Total savings available: ${formatMoney(maxWithdrawal)}`}
          </p>
          {errors.amount && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.amount}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="sav-date"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Date
          </label>
          <input
            id="sav-date"
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.date
                ? 'border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-200 focus:border-[#5638F5] focus:ring-[#5638F5]/20 dark:border-slate-700'
            }`}
          />
          {errors.date && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.date}
            </p>
          )}
        </div>
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="sav-description"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Description
        </label>
        <input
          id="sav-description"
          type="text"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="e.g. Emergency fund deposit, Laptop goal, Vacation withdrawal"
          maxLength={120}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
            errors.description
              ? 'border-rose-400 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-[#5638F5] focus:ring-[#5638F5]/20 dark:border-slate-700'
          }`}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.description}
          </p>
        )}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Savings transfers are stored separately and will not affect your normal Income, Expenses, or Budget calculations.
      </p>

      {/* Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
            formData.type === 'withdrawal'
              ? 'bg-amber-600 hover:bg-amber-700'
              : 'bg-[#5638F5] hover:bg-[#472bd9]'
          }`}
        >
          {isEditing
            ? 'Save Changes'
            : formData.type === 'withdrawal'
            ? 'Confirm Withdrawal'
            : 'Confirm Deposit'}
        </button>
      </div>
    </form>
  );
}
