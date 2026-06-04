const express = require('express');
const router = express.Router();
const db = require('../db');

// GET goals for a given month/year with current_spent
router.get('/', (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();
    const monthStr = `${year}-${String(month).padStart(2, '0')}`;

    const rows = db.prepare(`
      SELECT g.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color,
        COALESCE((
          SELECT SUM(t.amount) FROM transactions t
          WHERE t.category_id = g.category_id
            AND t.type = 'expense'
            AND strftime('%Y-%m', t.date) = ?
        ), 0) AS current_spent
      FROM budget_goals g
      LEFT JOIN categories c ON g.category_id = c.id
      WHERE g.month = ? AND g.year = ?
      ORDER BY c.name ASC
    `).all(monthStr, month, year);

    // Also get overall monthly goal (stored with category_id = NULL convention: use id=0)
    const overall = db.prepare(`
      SELECT * FROM budget_goals WHERE category_id IS NULL AND month = ? AND year = ?
    `).get(month, year);

    res.json({ goals: rows, overall: overall || null, month, year });
  } catch (err) {
    next(err);
  }
});

// POST upsert goal
router.post('/', (req, res, next) => {
  try {
    const { category_id, monthly_limit, month, year } = req.body;
    if (monthly_limit == null || !month || !year) {
      return res.status(400).json({ error: 'monthly_limit, month, and year are required' });
    }
    const limit = parseFloat(monthly_limit);
    if (isNaN(limit) || limit < 0) {
      return res.status(400).json({ error: 'monthly_limit must be a non-negative number' });
    }
    const result = db.prepare(`
      INSERT INTO budget_goals (category_id, monthly_limit, month, year)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(category_id, month, year) DO UPDATE SET monthly_limit = excluded.monthly_limit
    `).run(category_id || null, limit, parseInt(month), parseInt(year));
    const id = result.lastInsertRowid || db.prepare(
      'SELECT id FROM budget_goals WHERE category_id IS ? AND month = ? AND year = ?'
    ).get(category_id || null, parseInt(month), parseInt(year))?.id;
    const row = db.prepare('SELECT * FROM budget_goals WHERE id = ?').get(id);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
});

// PUT update goal
router.put('/:id', (req, res, next) => {
  try {
    const goal = db.prepare('SELECT * FROM budget_goals WHERE id = ?').get(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    const { monthly_limit } = req.body;
    if (monthly_limit != null) {
      db.prepare('UPDATE budget_goals SET monthly_limit = ? WHERE id = ?')
        .run(parseFloat(monthly_limit), req.params.id);
    }
    res.json(db.prepare('SELECT * FROM budget_goals WHERE id = ?').get(req.params.id));
  } catch (err) {
    next(err);
  }
});

// DELETE goal
router.delete('/:id', (req, res, next) => {
  try {
    const goal = db.prepare('SELECT id FROM budget_goals WHERE id = ?').get(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    db.prepare('DELETE FROM budget_goals WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
