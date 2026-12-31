import { createContext, useContext, useEffect, useState } from 'react';
import { calculateBudgetStatus } from '../utils/calculations';
import { createUniqueId, formatCurrency } from '../utils/formatters';
import {
  getUserStorageKeys,
  loadFromStorage,
  saveToStorage,
} from '../utils/storage';
import { useAuth } from './AuthContext';

// FinanceContext stores ALL user-specific financial data:
// transactions, budgets, notifications, and selected currency.
// Because keys include the user's unique ID, User A can never see User B's data.

const FinanceContext = createContext();

export function FinanceProvider({ children }) {
  const { currentUser } = useAuth();

  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [currency, setCurrency] = useState('INR');
  const [toast, setToast] = useState(null);

  // Track which user's data is currently loaded so we never accidentally
  // save User A's old React state into User B's localStorage key.
  const [loadedUserId, setLoadedUserId] = useState(null);

  // Load financial data whenever the logged-in user changes
  useEffect(() => {
    if (!currentUser) {
      setTransactions([]);
      setBudgets([]);
      setNotifications([]);
      setCurrency('INR');
      setLoadedUserId(null);
      return;
    }

    const keys = getUserStorageKeys(currentUser.id);
    setTransactions(loadFromStorage(keys.transactions, []));
    setBudgets(loadFromStorage(keys.budgets, []));
    setNotifications(loadFromStorage(keys.notifications, []));
    setCurrency(loadFromStorage(keys.currency, 'INR'));
    setLoadedUserId(currentUser.id);
  }, [currentUser]);

  // Save transactions whenever they change (only for the currently loaded user)
  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      const keys = getUserStorageKeys(currentUser.id);
      saveToStorage(keys.transactions, transactions);
    }
  }, [transactions, currentUser, loadedUserId]);

  // Save budgets whenever they change
  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      const keys = getUserStorageKeys(currentUser.id);
      saveToStorage(keys.budgets, budgets);
    }
  }, [budgets, currentUser, loadedUserId]);

  // Save notifications whenever they change
  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      const keys = getUserStorageKeys(currentUser.id);
      saveToStorage(keys.notifications, notifications);
    }
  }, [notifications, currentUser, loadedUserId]);

  // Save selected currency whenever it changes
  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      const keys = getUserStorageKeys(currentUser.id);
      saveToStorage(keys.currency, currency);
    }
  }, [currency, currentUser, loadedUserId]);

  // Auto-hide toast messages after 3 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Show a short popup message in the bottom-right corner
  function showToast(message, type = 'success') {
    setToast({ id: Date.now(), message, type });
  }

  // Format money using the current user's preferred currency
  function formatMoney(amount) {
    return formatCurrency(amount, currency);
  }

  // Add a notification entry to the current user's notification bell
  function addNotification(title, message, level = 'info') {
    const newNotification = {
      id: createUniqueId('notif'),
      title,
      message,
      level,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [newNotification, ...prev].slice(0, 30));
  }

  // Check if any budgets for a given month are exceeded or nearly reached
  function checkBudgetAlerts(monthKey, updatedTransactions, updatedBudgets) {
    const monthBudgets = updatedBudgets.filter((b) => b.month === monthKey);

    monthBudgets.forEach((budget) => {
      const status = calculateBudgetStatus(budget, updatedTransactions);
      const label = budget.category === 'Overall' ? 'Overall Monthly' : budget.category;

      if (status.isExceeded) {
        addNotification(
          `${label} Budget Exceeded`,
          `Spent ${formatCurrency(status.spent, currency)} of ${formatCurrency(status.limit, currency)} limit in ${monthKey}.`,
          'danger'
        );
      } else if (status.percentage >= 80) {
        addNotification(
          `${label} Budget Warning`,
          `You have used ${status.percentage}% of your ${label} budget for ${monthKey}.`,
          'warning'
        );
      }
    });
  }

  // CREATE: Add a new transaction
  function addTransaction(transactionData) {
    const newTransaction = {
      id: createUniqueId('tx'),
      type: transactionData.type,
      category: transactionData.category,
      amount: Number(Number(transactionData.amount).toFixed(2)),
      date: transactionData.date,
      description: transactionData.description.trim(),
      createdAt: new Date().toISOString(),
    };

    const updatedTransactions = [newTransaction, ...transactions];
    setTransactions(updatedTransactions);

    showToast(
      `${newTransaction.type === 'income' ? 'Income' : 'Expense'} added successfully.`
    );

    if (newTransaction.type === 'expense') {
      checkBudgetAlerts(newTransaction.date.slice(0, 7), updatedTransactions, budgets);
    }
  }

  // UPDATE: Edit an existing transaction using map()
  function updateTransaction(id, updatedData) {
    const updatedTransactions = transactions.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          type: updatedData.type,
          category: updatedData.category,
          amount: Number(Number(updatedData.amount).toFixed(2)),
          date: updatedData.date,
          description: updatedData.description.trim(),
          updatedAt: new Date().toISOString(),
        };
      }
      return item;
    });

    setTransactions(updatedTransactions);
    showToast('Transaction updated successfully.');

    if (updatedData.type === 'expense') {
      checkBudgetAlerts(updatedData.date.slice(0, 7), updatedTransactions, budgets);
    }
  }

  // DELETE: Remove a transaction using filter()
  function deleteTransaction(id) {
    const target = transactions.find((item) => item.id === id);
    const updatedTransactions = transactions.filter((item) => item.id !== id);
    setTransactions(updatedTransactions);
    showToast('Transaction deleted.', 'info');

    if (target) {
      addNotification(
        'Transaction Deleted',
        `Removed "${target.description}" (${formatCurrency(target.amount, currency)}).`,
        'info'
      );
    }
  }

  // Bulk import transactions parsed from a CSV file
  function importTransactions(newTransactions) {
    if (!newTransactions || newTransactions.length === 0) return;

    const updatedTransactions = [...newTransactions, ...transactions];
    setTransactions(updatedTransactions);
    addNotification(
      'CSV Import Completed',
      `Imported ${newTransactions.length} transaction(s) into your account.`,
      'success'
    );
    showToast(`Imported ${newTransactions.length} transactions.`);
  }

  // CREATE or UPDATE budget (prevents duplicate budget for same category & month)
  function addBudget(budgetData) {
    const existingBudget = budgets.find(
      (b) => b.category === budgetData.category && b.month === budgetData.month
    );

    if (existingBudget) {
      return {
        success: false,
        message: `A budget for "${budgetData.category}" in ${budgetData.month} already exists. Please edit it instead.`,
      };
    }

    const newBudget = {
      id: createUniqueId('budget'),
      category: budgetData.category,
      month: budgetData.month,
      amount: Number(Number(budgetData.amount).toFixed(2)),
      createdAt: new Date().toISOString(),
    };

    const updatedBudgets = [newBudget, ...budgets];
    setBudgets(updatedBudgets);
    showToast('Budget created successfully.');
    checkBudgetAlerts(newBudget.month, transactions, [newBudget]);
    return { success: true };
  }

  // UPDATE: Edit an existing budget using map()
  function updateBudget(id, updatedData) {
    const duplicate = budgets.find(
      (b) =>
        b.id !== id &&
        b.category === updatedData.category &&
        b.month === updatedData.month
    );

    if (duplicate) {
      return {
        success: false,
        message: `Another budget for "${updatedData.category}" in ${updatedData.month} already exists.`,
      };
    }

    const updatedBudgets = budgets.map((budget) => {
      if (budget.id === id) {
        return {
          ...budget,
          category: updatedData.category,
          month: updatedData.month,
          amount: Number(Number(updatedData.amount).toFixed(2)),
          updatedAt: new Date().toISOString(),
        };
      }
      return budget;
    });

    setBudgets(updatedBudgets);
    showToast('Budget updated successfully.');
    return { success: true };
  }

  // DELETE: Remove a budget using filter()
  function deleteBudget(id) {
    const updatedBudgets = budgets.filter((budget) => budget.id !== id);
    setBudgets(updatedBudgets);
    showToast('Budget deleted.', 'info');
  }

  // Notification actions
  function markNotificationAsRead(id) {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }

  function markAllNotificationsAsRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }

  function clearNotifications() {
    setNotifications([]);
    showToast('Notifications cleared.', 'info');
  }

  // Reset only the current user's financial data (never touches other users)
  function clearAllUserData() {
    setTransactions([]);
    setBudgets([]);
    setNotifications([]);
    showToast('All your financial data has been cleared.', 'info');
  }

  const unreadCount = notifications.filter((item) => !item.read).length;

  const value = {
    transactions,
    budgets,
    notifications,
    unreadCount,
    currency,
    setCurrency,
    formatMoney,
    toast,
    setToast,
    showToast,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    importTransactions,
    addBudget,
    updateBudget,
    deleteBudget,
    addNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
    clearAllUserData,
  };

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance() {
  return useContext(FinanceContext);
}
