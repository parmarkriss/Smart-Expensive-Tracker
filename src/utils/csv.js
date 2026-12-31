import { createUniqueId } from './formatters';

// Escape a value so commas, quotes, or line breaks do not break CSV format
function escapeCsvCell(value) {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

// Export an array of transactions to a downloadable .csv file
export function exportTransactionsToCsv(transactions, filename = 'smart-expense-transactions.csv') {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
  const rows = transactions.map((item) => [
    escapeCsvCell(item.date),
    escapeCsvCell(item.type),
    escapeCsvCell(item.category),
    escapeCsvCell(item.description),
    escapeCsvCell(item.amount),
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Parse a single CSV line safely, handling quoted commas like "Rent, utilities"
function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      // Handle escaped double quotes ("")
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

// Parse CSV text into validated transaction objects.
// Returns { imported: [...], skipped: number, error: string|null }
export function parseTransactionsCsv(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      imported: [],
      skipped: 0,
      error: 'CSV file must contain a header row and at least one transaction row.',
    };
  }

  // Normalize header names so column order works smoothly
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIndex = headers.indexOf('date');
  const typeIndex = headers.indexOf('type');
  const categoryIndex = headers.indexOf('category');
  const descriptionIndex = headers.indexOf('description');
  const amountIndex = headers.indexOf('amount');

  if (
    dateIndex === -1 ||
    typeIndex === -1 ||
    categoryIndex === -1 ||
    amountIndex === -1
  ) {
    return {
      imported: [],
      skipped: 0,
      error: 'CSV must include columns: Date, Type, Category, Description, Amount.',
    };
  }

  const imported = [];
  let skipped = 0;
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const date = cols[dateIndex] || '';
    const rawType = (cols[typeIndex] || '').toLowerCase();
    const category = cols[categoryIndex] || '';
    const description = descriptionIndex !== -1 ? cols[descriptionIndex] || category : category;
    const amount = Number(cols[amountIndex]);

    const isValidType = rawType === 'income' || rawType === 'expense';
    const isValidDate = dateRegex.test(date);
    const isValidAmount = !Number.isNaN(amount) && amount > 0;

    if (!isValidType || !isValidDate || !isValidAmount || !category) {
      skipped++;
      continue;
    }

    imported.push({
      id: createUniqueId('tx'),
      date,
      type: rawType,
      category,
      description: description || category,
      amount: Number(amount.toFixed(2)),
      createdAt: new Date().toISOString(),
    });
  }

  return {
    imported,
    skipped,
    error: imported.length === 0 ? 'No valid transaction rows were found in the CSV file.' : null,
  };
}
