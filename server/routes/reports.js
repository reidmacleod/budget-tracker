const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /monthly?month=&year= — per-category breakdown
router.get('/monthly', (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();
    const monthStr = `${year}-${String(month).padStart(2, '0')}`;

    const rows = db.prepare(`
      SELECT c.name AS category, c.icon, c.color,
        COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END), 0) AS expenses,
        COUNT(t.id) AS transaction_count
      FROM categories c
      LEFT JOIN transactions t
        ON t.category_id = c.id
        AND strftime('%Y-%m', t.date) = ?
      GROUP BY c.id
      HAVING income > 0 OR expenses > 0
      ORDER BY expenses DESC
    `).all(monthStr);

    const totals = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses
      FROM transactions
      WHERE strftime('%Y-%m', date) = ?
    `).get(monthStr);

    res.json({ month, year, categories: rows, totals });
  } catch (err) {
    next(err);
  }
});

// GET /ytd?year= — year-to-date by month
router.get('/ytd', (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const yearStr = String(year);

    const rows = db.prepare(`
      SELECT
        strftime('%Y-%m', date) AS month,
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expenses
      FROM transactions
      WHERE strftime('%Y', date) = ?
      GROUP BY month
      ORDER BY month ASC
    `).all(yearStr);

    const totals = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses
      FROM transactions
      WHERE strftime('%Y', date) = ?
    `).get(yearStr);

    // Label each month
    const labeled = rows.map((r) => {
      const [y, m] = r.month.split('-');
      return {
        ...r,
        label: new Date(parseInt(y), parseInt(m) - 1, 1).toLocaleString('default', { month: 'short' }),
      };
    });

    res.json({ year, months: labeled, totals });
  } catch (err) {
    next(err);
  }
});

// GET /comparison — last 6 months income vs expense
router.get('/comparison', (req, res, next) => {
  try {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.toISOString().slice(0, 7));
    }
    const placeholders = months.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT
        strftime('%Y-%m', date) AS month,
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expenses
      FROM transactions
      WHERE strftime('%Y-%m', date) IN (${placeholders})
      GROUP BY month
    `).all(...months);

    const data = months.map((m) => {
      const found = rows.find((r) => r.month === m);
      const [y, mo] = m.split('-');
      const label = new Date(parseInt(y), parseInt(mo) - 1, 1).toLocaleString('default', { month: 'short', year: '2-digit' });
      return found ? { ...found, label } : { month: m, label, income: 0, expenses: 0 };
    });

    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /export?start=&end= — CSV download
router.get('/export', (req, res, next) => {
  try {
    const { start, end } = req.query;
    const conditions = [];
    const params = [];
    if (start) { conditions.push('t.date >= ?'); params.push(start); }
    if (end) { conditions.push('t.date <= ?'); params.push(end); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db.prepare(`
      SELECT t.date, t.description, t.type, t.amount, c.name AS category, t.notes
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ${where}
      ORDER BY t.date DESC
    `).all(...params);

    const escape = (v) => {
      if (v == null) return '';
      const s = String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const header = 'Date,Description,Type,Amount,Category,Notes\n';
    const csvBody = rows.map((r) =>
      [r.date, r.description, r.type, r.amount.toFixed(2), r.category || '', r.notes || '']
        .map(escape).join(',')
    ).join('\n');

    const filename = `transactions-${start || 'all'}-${end || 'all'}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(header + csvBody);
  } catch (err) {
    next(err);
  }
});

// GET /top-categories?month=&year= — ranked spending
router.get('/top-categories', (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();
    const monthStr = `${year}-${String(month).padStart(2, '0')}`;

    const rows = db.prepare(`
      SELECT c.name, c.icon, c.color,
        SUM(t.amount) AS total
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.type = 'expense' AND strftime('%Y-%m', t.date) = ?
      GROUP BY t.category_id
      ORDER BY total DESC
      LIMIT 10
    `).all(monthStr);

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
