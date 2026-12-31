import { useRef, useState } from 'react';
import {
  Download,
  Plus,
  RotateCcw,
  Search,
  Upload,
  Wallet,
} from 'lucide-react';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import TransactionForm from '../components/transactions/TransactionForm';
import TransactionList from '../components/transactions/TransactionList';
import { ALL_CATEGORIES } from '../constants/categories';
import { useFinance } from '../context/FinanceContext';
import {
  calculateTotalExpenses,
  calculateTotalIncome,
} from '../utils/calculations';
import { exportTransactionsToCsv, parseTransactionsCsv } from '../utils/csv';

export default function TransactionsPage() {
  const {
    transactions,
    formatMoney,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    importTransactions,
    showToast,
  } = useFinance();

  // Search, filter, and sort states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');

  // Modal & confirmation states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);

  const fileInputRef = useRef(null);

  // Filter transactions step by step using simple conditions
  const filteredTransactions = transactions.filter((item) => {
    const query = searchTerm.trim().toLowerCase();
    if (query) {
      const matchesDescription = item.description.toLowerCase().includes(query);
      const matchesCategory = item.category.toLowerCase().includes(query);
      if (!matchesDescription && !matchesCategory) {
        return false;
      }
    }

    if (filterType !== 'all' && item.type !== filterType) {
      return false;
    }

    if (filterCategory !== 'all' && item.category !== filterCategory) {
      return false;
    }

    if (filterDateFrom && item.date < filterDateFrom) {
      return false;
    }

    if (filterDateTo && item.date > filterDateTo) {
      return false;
    }

    return true;
  });

  // Sort the filtered copy by Date or Amount
  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    if (sortBy === 'date-desc') {
      return (b.date || '').localeCompare(a.date || '');
    }
    if (sortBy === 'date-asc') {
      return (a.date || '').localeCompare(b.date || '');
    }
    if (sortBy === 'amount-desc') {
      return Number(b.amount) - Number(a.amount);
    }
    if (sortBy === 'amount-asc') {
      return Number(a.amount) - Number(b.amount);
    }
    return 0;
  });

  const filteredIncome = calculateTotalIncome(sortedTransactions);
  const filteredExpense = calculateTotalExpenses(sortedTransactions);

  const hasActiveFilters =
    searchTerm !== '' ||
    filterType !== 'all' ||
    filterCategory !== 'all' ||
    filterDateFrom !== '' ||
    filterDateTo !== '';

  function handleClearFilters() {
    setSearchTerm('');
    setFilterType('all');
    setFilterCategory('all');
    setFilterDateFrom('');
    setFilterDateTo('');
    setSortBy('date-desc');
  }

  function handleOpenAdd() {
    setEditingTx(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(tx) {
    setEditingTx(tx);
    setIsModalOpen(true);
  }

  function handleFormSubmit(formData) {
    if (editingTx) {
      updateTransaction(editingTx.id, formData);
    } else {
      addTransaction(formData);
    }
    setIsModalOpen(false);
    setEditingTx(null);
  }

  function handleExportCsv() {
    if (sortedTransactions.length === 0) {
      showToast('No transactions to export.', 'error');
      return;
    }
    exportTransactionsToCsv(sortedTransactions, 'transactions-export.csv');
    showToast(`Exported ${sortedTransactions.length} transactions to CSV.`);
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
            `Imported ${result.imported.length} rows (${result.skipped} invalid skipped).`,
            'info'
          );
        }
      }
    };
    reader.readAsText(file);

    // Reset file input so the same file can be selected again later
    event.target.value = '';
  }

  return (
    <div className="space-y-6">
      {/* Page header & actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            All Transactions
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Add, edit, delete, search, filter, sort, or import/export CSV records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search description or category..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Type filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            aria-label="Filter by type"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          {/* Category filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">All Categories</option>
            {ALL_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          {/* Sort dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort transactions"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="date-desc">Date: Newest First</option>
            <option value="date-asc">Date: Oldest First</option>
            <option value="amount-desc">Amount: High to Low</option>
            <option value="amount-asc">Amount: Low to High</option>
          </select>

          {/* Reset filters button */}
          <button
            type="button"
            onClick={handleClearFilters}
            disabled={!hasActiveFilters && sortBy === 'date-desc'}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Date range row */}
        <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Date range:</span>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              aria-label="From date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
            <span>to</span>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              aria-label="To date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Showing <strong className="text-slate-900 dark:text-white">{sortedTransactions.length}</strong> of {transactions.length}
            </span>
            <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              Income: {formatMoney(filteredIncome)}
            </span>
            <span className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              Expense: {formatMoney(filteredExpense)}
            </span>
          </div>
        </div>
      </div>

      {/* Transactions Table / List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        {sortedTransactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={
              transactions.length === 0
                ? 'No transactions added yet'
                : 'No matching transactions found'
            }
            description={
              transactions.length === 0
                ? 'Start by adding your first income or expense, or import a CSV file with Date, Type, Category, Description, Amount columns.'
                : 'Try changing your search keyword, category, type, or date range.'
            }
            actionLabel={transactions.length === 0 ? 'Add Transaction' : 'Clear Filters'}
            onAction={transactions.length === 0 ? handleOpenAdd : handleClearFilters}
          />
        ) : (
          <TransactionList
            transactions={sortedTransactions}
            onEdit={handleOpenEdit}
            onDelete={(tx) => setDeletingTx(tx)}
          />
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTx(null);
        }}
        title={editingTx ? 'Edit Transaction' : 'Add Transaction'}
      >
        <TransactionForm
          initialData={editingTx}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingTx(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => {
          if (deletingTx) {
            deleteTransaction(deletingTx.id);
          }
        }}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deletingTx?.description || ''}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
