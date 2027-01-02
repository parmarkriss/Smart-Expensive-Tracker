import { useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Lock,
  Moon,
  ShieldAlert,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { CURRENCIES } from '../constants/categories';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../context/ThemeContext';
import { exportTransactionsToCsv, parseTransactionsCsv } from '../utils/csv';
import { formatDate } from '../utils/formatters';

export default function SettingsPage() {
  const { currentUser, updateProfileName, changePassword } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    transactions,
    budgets,
    currency,
    setCurrency,
    importTransactions,
    clearAllUserData,
    showToast,
  } = useFinance();

  // Profile name form state
  const [nameInput, setNameInput] = useState(currentUser?.name || '');
  const [nameError, setNameError] = useState('');

  // Change password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  // Confirm reset modal state
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const fileInputRef = useRef(null);

  function handleNameSubmit(event) {
    event.preventDefault();
    const result = updateProfileName(nameInput);
    if (!result.success) {
      setNameError(result.message);
      return;
    }
    setNameError('');
    showToast(result.message);
  }

  function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError('');

    if (!passwordForm.currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    const result = changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });

    if (!result.success) {
      setPasswordError(result.message);
      return;
    }

    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showToast(result.message);
  }

  function handleExportCsv() {
    if (transactions.length === 0) {
      showToast('No transactions available to export.', 'error');
      return;
    }
    const safeName = (currentUser?.name || 'user').toLowerCase().replace(/\s+/g, '-');
    exportTransactionsToCsv(transactions, `${safeName}-transactions.csv`);
    showToast(`Exported ${transactions.length} transactions to CSV.`);
  }

  function handleImportFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = parseTransactionsCsv(String(reader.result || ''));
      if (result.error) {
        showToast(result.error, 'error');
      } else {
        importTransactions(result.imported);
        if (result.skipped > 0) {
          showToast(
            `Imported ${result.imported.length} rows (${result.skipped} skipped).`,
            'info'
          );
        }
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  const memberSince = currentUser?.createdAt
    ? formatDate(currentUser.createdAt.slice(0, 10))
    : '-';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Profile & Settings
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, preferences, password, and CSV data backup
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Details Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Profile Information
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Member since {memberSince}
              </p>
            </div>
          </div>

          <form onSubmit={handleNameSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setNameError('');
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {nameError && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Email address
              </label>
              <input
                type="email"
                value={currentUser?.email || ''}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400"
              />
            </div>

            <div className="break-all rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
              Account ID: <code className="font-mono">{currentUser?.id}</code>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Save Profile
            </button>
          </form>
        </div>

        {/* Appearance & Currency Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Preferences
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Choose your preferred display currency and interface theme
          </p>

          <div className="mt-5 space-y-5">
            {/* Currency selection */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Display Currency
              </label>
              <div className="grid grid-cols-2 gap-3">
                {Object.values(CURRENCIES).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code);
                      showToast(`Currency switched to ${item.code}.`);
                    }}
                    className={`rounded-xl border px-4 py-3 text-left transition ${
                      currency === item.code
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <p className="text-base font-bold">{item.symbol} {item.code}</p>
                    <p className="text-xs opacity-80">{item.label}</p>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Note: Switching currency changes display formatting without converting amounts.
              </p>
            </div>

            {/* Theme selection */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Theme Mode
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    theme === 'light'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    theme === 'dark'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  Dark Mode
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Change Password
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update your local account password
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
            >
              {showPasswords ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {passwordError && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {passwordError}
              </p>
            )}

            <input
              type={showPasswords ? 'text' : 'password'}
              placeholder="Current password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  currentPassword: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type={showPasswords ? 'text' : 'password'}
              placeholder="New password (min 6 characters)"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  newPassword: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type={showPasswords ? 'text' : 'password'}
              placeholder="Confirm new password"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  confirmPassword: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Data Management & CSV Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Data Backup & Management
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Stored records: <strong>{transactions.length}</strong>{' '}
            {transactions.length === 1 ? 'transaction' : 'transactions'} and{' '}
            <strong>{budgets.length}</strong>{' '}
            {budgets.length === 1 ? 'budget' : 'budgets'} in your private account
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            CSV format: <code>Date,Type,Category,Description,Amount</code> (date as{' '}
            <code>YYYY-MM-DD</code>, type as <code>income</code> or <code>expense</code>).
          </p>

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
              Danger Zone
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Clearing data removes only your transactions, budgets, and notifications.
              Other registered accounts remain untouched.
            </p>
            <button
              type="button"
              onClick={() => setIsClearDialogOpen(true)}
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
              Clear My Financial Data
            </button>
          </div>
        </div>
      </div>

      {/* Security Learning Note */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-5 py-4 text-sm text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <p className="text-xs leading-relaxed sm:text-sm">
          <strong>Important Notice:</strong> This application uses frontend-only
          authentication and stores all data in browser <code>localStorage</code> for
          learning purposes. It is not a production-secure backend system.
        </p>
      </div>

      <ConfirmDialog
        isOpen={isClearDialogOpen}
        onClose={() => setIsClearDialogOpen(false)}
        onConfirm={clearAllUserData}
        title="Clear All Financial Data"
        message="This will permanently delete all transactions, budgets, and notifications for your account only. Are you sure you want to continue?"
        confirmLabel="Clear Everything"
      />
    </div>
  );
}
