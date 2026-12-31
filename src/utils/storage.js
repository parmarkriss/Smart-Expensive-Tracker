// Simple helper functions for reading and writing data in localStorage.
// localStorage only stores strings, so we use JSON.stringify() when saving
// and JSON.parse() when reading.

export const STORAGE_KEYS = {
  USERS: 'set_users',
  CURRENT_USER_ID: 'set_current_user_id',
  THEME: 'set_theme',
};

// Build user-specific localStorage keys so User A and User B never share data.
export function getUserStorageKeys(userId) {
  return {
    transactions: `set_transactions_${userId}`,
    budgets: `set_budgets_${userId}`,
    notifications: `set_notifications_${userId}`,
    currency: `set_currency_${userId}`,
    savingsRecords: `set_savings_records_${userId}`,
    savingsGoal: `set_savings_goal_${userId}`,
  };
}

// Read JSON data from localStorage safely. Returns fallbackValue if missing or invalid.
export function loadFromStorage(key, fallbackValue) {
  try {
    const savedData = localStorage.getItem(key);
    if (savedData === null) {
      return fallbackValue;
    }
    return JSON.parse(savedData);
  } catch (error) {
    console.error(`Could not read "${key}" from localStorage:`, error);
    return fallbackValue;
  }
}

// Save any JavaScript value as a JSON string in localStorage.
export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save "${key}" to localStorage:`, error);
  }
}

// Remove a key from localStorage.
export function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Could not remove "${key}" from localStorage:`, error);
  }
}
