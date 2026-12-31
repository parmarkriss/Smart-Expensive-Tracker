# Smart Expense Tracker (React.js + Vite)

A modern, responsive personal finance dashboard built with **React.js**, **Vite**, **Tailwind CSS**, **Recharts**, and **localStorage**. Designed specifically for a **Fresher Front-End Developer portfolio** with clean, readable, beginner-to-intermediate JavaScript logic.

> **Important Security Notice:** This is a **frontend-only** learning and portfolio project. User accounts and financial data are stored locally in the browser using `localStorage` with no backend server or database. **It is NOT secure production authentication.** Never enter real banking credentials or sensitive passwords.

---

## 1. Project Overview

Smart Expense Tracker helps users record daily income and expenses, track monthly and category budgets, visualize spending trends with interactive charts, export/import CSV files, and view rule-based financial insights.

Every registered user gets an **isolated personal workspace** — User A can never see User B's transactions, budgets, or notifications. All data persists across logout and browser refresh.

---

## 2. Technology Used

- **React.js 19** — Functional components, hooks (`useState`, `useEffect`, `useContext`)
- **Vite** — Fast development server and production bundler
- **JavaScript (ES6+)** — Clean functions, `map()`, `filter()`, `find()`, `reduce()`
- **Tailwind CSS v4** — Utility-first styling with class-based Dark & Light Mode
- **React Router DOM v7** — Client-side routing and protected routes
- **Context API** — Global state for Auth, Finance data, and Theme
- **Recharts** — Responsive Bar, Pie/Donut, and Area charts
- **Lucide React** — Crisp UI icons
- **localStorage** — Browser-based data persistence

---

## 3. Folder Structure

```text
Smart Expensive Tracker/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── LEARNING-GUIDE.md
└── src/
    ├── main.jsx                       # React entry point
    ├── index.css                      # Tailwind CSS + dark mode setup
    ├── App.jsx                        # Context providers & router setup
    ├── constants/
    │   └── categories.js              # Income/expense categories, colors, currencies
    ├── utils/
    │   ├── storage.js                 # Safe localStorage load/save/remove helpers
    │   ├── formatters.js              # Currency (INR/USD), dates, IDs, relative time
    │   ├── validation.js              # Form validation rules
    │   ├── calculations.js            # Income, expense, balance, budget, charts, insights
    │   └── csv.js                     # CSV export & import parser
    ├── context/
    │   ├── ThemeContext.jsx           # Light / Dark mode state
    │   ├── AuthContext.jsx            # Register, login, logout, profile & password
    │   └── FinanceContext.jsx         # Per-user transactions, budgets, notifications
    ├── components/
    │   ├── common/
    │   │   ├── ProtectedRoute.jsx     # Redirects logged-out users to /login
    │   │   ├── Modal.jsx              # Reusable modal dialog
    │   │   ├── ConfirmDialog.jsx      # Reusable delete/reset confirmation modal
    │   │   ├── EmptyState.jsx         # Friendly empty state card
    │   │   ├── StatCard.jsx           # Reusable KPI summary card
    │   │   ├── ProgressBar.jsx        # Color-coded budget progress bar
    │   │   └── Toast.jsx              # Bottom-right success/error feedback toast
    │   ├── layout/
    │   │   ├── AppLayout.jsx          # Main authenticated shell (Sidebar + Navbar + Outlet)
    │   │   ├── Sidebar.jsx            # Responsive navigation sidebar + logout
    │   │   └── Navbar.jsx             # Top bar: currency, theme, notifications bell
    │   ├── transactions/
    │   │   ├── TransactionForm.jsx    # Controlled Add/Edit transaction form
    │   │   └── TransactionList.jsx    # Desktop table & mobile card list
    │   ├── budgets/
    │   │   └── BudgetForm.jsx         # Controlled Add/Edit budget form
    │   └── charts/
    │       ├── IncomeExpenseChart.jsx # Recharts BarChart (Income vs Expense)
    │       ├── CategoryPieChart.jsx   # Recharts PieChart (Category breakdown)
    │       └── SpendingTrendChart.jsx # Recharts AreaChart (Spending trends)
    └── pages/
        ├── LoginPage.jsx
        ├── RegisterPage.jsx
        ├── DashboardPage.jsx
        ├── TransactionsPage.jsx
        ├── BudgetsPage.jsx
        ├── AnalyticsPage.jsx
        ├── InsightsPage.jsx
        └── SettingsPage.jsx
```

---

## 4. Features Explanation

1. **Authentication (Frontend-Only, No Demo Login)**
   - Register with Full Name, Email, Password, and Confirm Password.
   - Login with Email and Password.
   - Show/Hide password toggles, inline validation errors, duplicate email prevention.
   - Protected routes redirect unauthenticated visitors to `/login`.
   - Separate localStorage keys per user ID guarantee strict data isolation.
2. **Dashboard**
   - Live KPI cards: Total Balance, Total Income, Total Expenses, Monthly Savings (with savings rate %).
   - Income vs Expense Bar Chart (last 6 months), Expense Category Donut Chart, Daily Spending Overview Area Chart, Budget Progress bars, and Recent 5 Transactions.
   - Automatic warning banner when any monthly budget is exceeded.
3. **Transactions**
   - Add, Edit, and Delete income or expense entries with confirmation dialogs.
   - Separate category dropdowns for Income and Expense.
   - Search by description/category, filter by Type, Category, and Date Range, sort by Date or Amount.
   - Export filtered transactions to CSV and import CSV files with row validation.
4. **Budget Management**
   - Set an Overall Monthly Budget and Category-wise Budgets for any month.
   - Edit and Delete budgets with confirmation dialogs.
   - Automatic Spent, Remaining, and Percentage calculations with green/amber/red progress bars.
   - Budget Exceeded Warning banner and bell notifications.
5. **Analytics**
   - Toggle between **Weekly** (last 7 days), **Monthly** (pick any month), and **Yearly** (pick any year) reports.
   - Period Income, Period Expenses, Average Daily Expense, and Highest Spending Category cards.
   - Recharts Income vs Expense, Spending Trend, Category Pie Chart, and detailed category table.
6. **Smart Insights (No AI API)**
   - Rule-based JavaScript insights using simple `if/else` conditions:
     - Highest spending category
     - Monthly spending comparison (current vs previous month)
     - Savings percentage rating
     - Average daily spending
     - Exceeded and near-limit budget warnings
7. **Additional Features**
   - Dark & Light Mode toggle (saved in `localStorage`)
   - INR (`₹`) & USD (`$`) currency display switcher (updates the whole app instantly)
   - CSV Export and Import (accessible on Transactions and Settings pages)
   - Profile Settings (update name, change password, clear current user's financial data)
   - Notification bell with unread badge, read-all, and clear-all actions

---

## 5. Important React Concepts Used

- **Functional Components** — Every component and page is a clean JavaScript function returning JSX.
- **Controlled Forms** — Every input value is stored in React state (`useState`) and updated via `onChange`.
- **Props** — Parent components pass data and callback handlers (like `onSubmit`, `onEdit`, `onDelete`) to reusable child components.
- **`useState`** — Manages form inputs, modals, filters, active tabs, users, transactions, budgets, and notifications.
- **`useEffect`** — Syncs React state with `localStorage`, updates the `.dark` class on `<html>`, listens for `Escape` key in modals, and auto-hides toast notifications.
- **`useContext`** — Shares `AuthContext`, `FinanceContext`, and `ThemeContext` cleanly without prop drilling.
- **React Router DOM** — Handles navigation (`Link`, `NavLink`, `useNavigate`, `useLocation`, `Outlet`, `Navigate`).

---

## 6. Explanation of CRUD Operations

Transactions and Budgets both implement full CRUD inside `src/context/FinanceContext.jsx`:

- **Create (`addTransaction` / `addBudget`)** — Creates a new object with a unique ID and adds it to state using the spread operator: `[newTransaction, ...transactions]`.
- **Read** — Pages read `transactions` and `budgets` from `useFinance()` and render them using `.map()` and `.filter()`.
- **Update (`updateTransaction` / `updateBudget`)** — Loops over the array using `.map()`, replaces only the matching `id` with updated fields, and returns a new array.
- **Delete (`deleteTransaction` / `deleteBudget`)** — Uses `.filter()` to keep every item except the matching `id`.

---

## 7. Data Flow (Form → Context → localStorage → Dashboard)

1. A user submits `TransactionForm` (e.g., adds a ₹500 Food & Dining expense).
2. `TransactionForm` validates the inputs using `validateTransactionForm()`.
3. It calls the `onSubmit(formData)` prop provided by `DashboardPage` or `TransactionsPage`.
4. The page calls `addTransaction(formData)` from `FinanceContext`.
5. `FinanceContext` updates the `transactions` state array and triggers budget alert checks.
6. A `useEffect` in `FinanceContext` automatically saves the updated array to `localStorage` under `set_transactions_${currentUser.id}`.
7. Because `DashboardPage`, `BudgetsPage`, `AnalyticsPage`, and `InsightsPage` all read from `useFinance()`, every KPI card, chart, progress bar, and insight updates automatically.

---

## 8. How `localStorage` Works in This Project

Browser `localStorage` only stores **strings**. Our helper in `src/utils/storage.js` wraps it with JSON conversion:

- **Saving:** `localStorage.setItem(key, JSON.stringify(value))`
- **Reading:** `JSON.parse(localStorage.getItem(key))`

Keys used:

| Key | Purpose |
| --- | --- |
| `set_users` | Array of registered user objects |
| `set_current_user_id` | ID of the currently logged-in user (removed on logout) |
| `set_theme` | Saved theme (`"light"` or `"dark"`) |
| `set_transactions_<userId>` | Transactions belonging **only** to that user |
| `set_budgets_<userId>` | Budgets belonging **only** to that user |
| `set_notifications_<userId>` | Notifications belonging **only** to that user |
| `set_currency_<userId>` | Preferred currency (`"INR"` or `"USD"`) for that user |

---

## 9. Important JavaScript Calculations (with Examples)

All core math lives in `src/utils/calculations.js`:

```js
// Total Income
const totalIncome = transactions
  .filter((item) => item.type === 'income')
  .reduce((sum, item) => sum + Number(item.amount), 0);

// Example: Salary ₹50,000 + Freelance ₹10,000 = ₹60,000
```

```js
// Total Expenses
const totalExpenses = transactions
  .filter((item) => item.type === 'expense')
  .reduce((sum, item) => sum + Number(item.amount), 0);

// Example: Rent ₹15,000 + Food ₹4,000 = ₹19,000
```

```js
// Balance & Savings Percentage
const balance = totalIncome - totalExpenses; // ₹60,000 - ₹19,000 = ₹41,000
const savingsRate = ((monthlySavings / monthlyIncome) * 100).toFixed(1); // "68.3"
```

```js
// Budget Remaining & Percentage Used
const remaining = limit - spent; // ₹5,000 - ₹4,000 = ₹1,000
const percentage = (spent / limit) * 100; // (4000 / 5000) * 100 = 80%
```

---

## 10. Installation and Run Commands

```bash
# 1. Install dependencies
npm install

# 2. Configure the AI Assistant backend (copy .env.example to .env and add your Gemini API key)
cp .env.example .env

# 3. Start the backend API server (Terminal 1 — runs on http://localhost:3001)
npm run server

# 4. Start the frontend development server (Terminal 2 — runs on http://localhost:5173)
npm run dev

# 5. Create a production build
npm run build

# 6. Preview the production build locally
npm run preview
```

### AI Assistant (Google Gemini API) Setup

The embedded **SmartExpense Assistant** uses the official **Google GenAI SDK (`@google/genai`)** through a secure Express backend ([server/index.js](./server/index.js)) so your API key is **never exposed** to the browser:

- **Knowledge Base:** [server/knowledgeBase.js](./server/knowledgeBase.js) documents every actual page, button, category, chart, setting, and limitation of this app.
- **Environment variables (`.env`):**
  - `GEMINI_API_KEY` — Your Google Gemini API key from Google AI Studio (server-side only; never prefix with `VITE_`).
  - `GEMINI_MODEL` — Optional eligible free-tier model name (default: `gemini-3.5-flash-lite`).
  - `PORT` — Optional backend port (default: `3001`).
- **Security:** Includes strict role/length validation, `50kb` payload limit, and IP-based rate limiting (20 requests/minute).
- **Proxy:** [vite.config.js](./vite.config.js) proxies `/api/*` requests to `http://localhost:3001` during development.

---

## 11. Known Limitations of Frontend-Only Authentication

- **No encryption / hashing:** User passwords are stored in plain text inside browser `localStorage` strictly for learning/demo purposes.
- **Browser-local storage:** Data exists only in the current browser and device. Clearing browser site data deletes all accounts and records.
- **No password reset via email:** Because there is no backend server, forgotten passwords cannot be emailed.
- **DevTools access:** Anyone with physical access to the browser can inspect or modify `localStorage`.
- **Single-browser currency display:** Switching between INR (`₹`) and USD (`$`) updates the currency formatting symbol and locale — it does not call an exchange-rate API to convert numbers.

---

For a line-by-line beginner walkthrough of how every file and hook in this codebase works, read [LEARNING-GUIDE.md](./LEARNING-GUIDE.md).
