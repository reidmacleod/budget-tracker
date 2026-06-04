const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Routes
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/goals', require('./routes/goals'));
app.use('/api/reports', require('./routes/reports'));

// Dashboard — aggregated stats in one call
app.get('/api/dashboard', (req, res, next) => {
  try {
    const db = require('./db');
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);

    const monthTotals = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses
      FROM transactions
      WHERE strftime('%Y-%m', date) = ?
    `).get(currentMonth);

    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.toISOString().slice(0, 7));
    }
    const placeholders = months.map(() => '?').join(',');
    const monthlyRows = db.prepare(`
      SELECT
        strftime('%Y-%m', date) AS month,
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expenses
      FROM transactions
      WHERE strftime('%Y-%m', date) IN (${placeholders})
      GROUP BY month
    `).all(...months);

    const monthlyData = months.map((m) => {
      const found = monthlyRows.find((r) => r.month === m);
      const [y, mo] = m.split('-');
      const label = new Date(parseInt(y), parseInt(mo) - 1, 1)
        .toLocaleString('default', { month: 'short', year: '2-digit' });
      return found ? { ...found, label } : { month: m, label, income: 0, expenses: 0 };
    });

    const byCategory = db.prepare(`
      SELECT c.name, c.color, c.icon,
        COALESCE(SUM(t.amount), 0) AS value
      FROM categories c
      LEFT JOIN transactions t
        ON t.category_id = c.id
        AND t.type = 'expense'
        AND strftime('%Y-%m', t.date) = ?
      GROUP BY c.id
      HAVING value > 0
      ORDER BY value DESC
    `).all(currentMonth);

    const recent = db.prepare(`
      SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ORDER BY t.date DESC, t.created_at DESC
      LIMIT 10
    `).all();

    const savings = monthTotals.total_income > 0
      ? ((monthTotals.total_income - monthTotals.total_expenses) / monthTotals.total_income) * 100
      : 0;

    res.json({
      monthTotals: {
        ...monthTotals,
        remaining: monthTotals.total_income - monthTotals.total_expenses,
        savings_rate: Math.max(0, savings),
      },
      monthlyData,
      byCategory,
      recent,
    });
  } catch (err) {
    next(err);
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`Budget Tracker API running on http://localhost:${PORT}`);
});
