// Simple validation helper functions for authentication, transactions, and budgets.
// Each function returns an object of errors (empty object means valid).

// Check if an email has a basic valid format like name@example.com
export function isValidEmail(email) {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email.trim());
}

// Validate registration form fields
export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};

  if (!name.trim()) {
    errors.name = 'Please enter your full name.';
  } else if (name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }

  if (!email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please create a password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

// Validate login form fields
export function validateLoginForm({ email, password }) {
  const errors = {};

  if (!email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter your password.';
  }

  return errors;
}

// Validate transaction form fields (for both add and edit)
export function validateTransactionForm({ type, category, amount, date, description }) {
  const errors = {};

  if (type !== 'income' && type !== 'expense') {
    errors.type = 'Please select Income or Expense.';
  }

  if (!category || !category.trim()) {
    errors.category = 'Please choose a category.';
  }

  const numericAmount = Number(amount);
  if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
    errors.amount = 'Please enter an amount greater than 0.';
  } else if (numericAmount > 100000000) {
    errors.amount = 'Amount is too large.';
  }

  if (!date) {
    errors.date = 'Please select a transaction date.';
  }

  if (!description || !description.trim()) {
    errors.description = 'Please enter a short description.';
  } else if (description.trim().length > 120) {
    errors.description = 'Description must be 120 characters or less.';
  }

  return errors;
}

// Validate budget form fields
export function validateBudgetForm({ category, amount, month }) {
  const errors = {};

  if (!category || !category.trim()) {
    errors.category = 'Please select a budget category.';
  }

  const numericAmount = Number(amount);
  if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
    errors.amount = 'Budget limit must be greater than 0.';
  }

  if (!month) {
    errors.month = 'Please select a month.';
  }

  return errors;
}
