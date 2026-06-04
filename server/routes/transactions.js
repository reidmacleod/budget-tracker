const express = require('express');
const router = express.Router();
const db = require('../db');

const ALLOWED_SORT = ['date', 'amount', 'description', 'category_name'];
const ALLOWED_ORDER = ['asc', 'desc'];

// GET /summary — MUST be before /:id
router.get('/summary', (req, res, next) => {
  try {
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);

    // Current month totals
    const monthTotals = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses
      FROM transactions
      WHERE strftime('%Y-%m', date) = ?
    `).get(currentMonth);

    // Last 6 months bar chart data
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
      ORDER BY month ASC
    `).all(...months);

    // Fill in months with no data
    const monthlyData = months.map((m) => {
      const found = rows.find((r) => r.month === m);
      const [year, monthNum] = m.split('-');
      const label = new Date(parseInt(year), parseInt(monthNum) - 1, 1)
        .toLocaleString('default', { month: 'short', year: '2-digit' });
      return found ? { ...found, label } : { month: m, label, income: 0, expenses: 0 };
    });

    // Spending by category (current month)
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

    // Recent 10 transactions
    const recent = db.prepare(`
      SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ORDER BY t.date DESC, t.created_at DESC
      LIMIT 10
    `).all();

    res.json({
      monthTotals,
      monthlyData,
      byCategory,
      recent,
    });
  } catch (err) {
    next(err);
  }
});

// GET all transactions with filtering/sorting
router.get('/', (req, res, next) => {
  try {
    const { start, end, category_id, type, search, sort = 'date', order = 'desc' } = req.query;
    const sortCol = ALLOWED_SORT.includes(sort) ? (sort === 'category_name' ? 'c.name' : `t.${sort}`) : 't.date';
    const sortOrder = ALLOWED_ORDER.includes(order) ? order : 'desc';

    const conditions = [];
    const params = [];

    if (start) { conditions.push("t.date >= ?"); params.push(start); }
    if (end) { conditions.push("t.date <= ?"); params.push(end); }
    if (category_id) { conditions.push("t.category_id = ?"); params.push(category_id); }
    if (type) { conditions.push("t.type = ?"); params.push(type); }
    if (search) { conditions.push("t.description LIKE ?"); params.push(`%${search}%`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db.prepare(`
      SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ${where}
      ORDER BY ${sortCol} ${sortOrder}, t.created_at DESC
    `).all(...params);

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET single transaction
router.get('/:id', (req, res, next) => {
  try {
    const row = db.prepare(`
      SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Transaction not found' });
    res.json(row);
  } catch (err) {
    next(err);
  }
});

// POST create transaction
router.post('/', (req, res, next) => {
  try {
    const { date, description, amount, type, category_id, notes } = req.body;
    if (!date || !description || amount == null || !type) {
      return res.status(400).json({ error: 'date, description, amount, and type are required' });
    }
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: 'type must be income or expense' });
    }
    const absAmount = Math.abs(parseFloat(amount));
    if (isNaN(absAmount) || absAmount <= 0) {
      return res.status(400).json({ error: 'amount must be a positive number' });
    }
    const result = db.prepare(`
      INSERT INTO transactions (date, description, amount, type, category_id, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(date, description.trim(), absAmount, type, category_id || null, notes || null);
    const row = db.prepare(`
      SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
      FROM transactions t LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
});

// PUT update transaction
router.put('/:id', (req, res, next) => {
  try {
    const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Transaction not found' });
    const { date, description, amount, type, category_id, notes } = req.body;
    const newAmount = amount != null ? Math.abs(parseFloat(amount)) : existing.amount;
    db.prepare(`
      UPDATE transactions SET
        date = COALESCE(?, date),
        description = COALESCE(?, description),
        amount = ?,
        type = COALESCE(?, type),
        category_id = CASE WHEN ? IS NOT NULL THEN ? ELSE category_id END,
        notes = COALESCE(?, notes)
      WHERE id = ?
    `).run(
      date || null,
      description ? description.trim() : null,
      newAmount,
      type || null,
      category_id !== undefined ? category_id : null,
      category_id !== undefined ? category_id : null,
      notes !== undefined ? notes : null,
      req.params.id
    );
    const row = db.prepare(`
      SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
      FROM transactions t LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(req.params.id);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

// DELETE transaction
router.delete('/:id', (req, res, next) => {
  try {
    const existing = db.prepare('SELECT id FROM transactions WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Transaction not found' });
    db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
