const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all categories with current month spending
router.get('/', (req, res, next) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const rows = db.prepare(`
      SELECT c.*,
        COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS month_spent
      FROM categories c
      LEFT JOIN transactions t
        ON t.category_id = c.id
        AND strftime('%Y-%m', t.date) = ?
      GROUP BY c.id
      ORDER BY c.is_default DESC, c.name ASC
    `).all(currentMonth);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST create custom category
router.post('/', (req, res, next) => {
  try {
    const { name, icon, color } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    const result = db.prepare(
      'INSERT INTO categories (name, icon, color, is_default) VALUES (?, ?, ?, 0)'
    ).run(name.trim(), icon || '📦', color || '#6b7280');
    const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
});

// PUT update category
router.put('/:id', (req, res, next) => {
  try {
    const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    if (!cat) return res.status(404).json({ error: 'Category not found' });
    const { name, icon, color } = req.body;
    db.prepare(`
      UPDATE categories SET
        name = COALESCE(?, name),
        icon = COALESCE(?, icon),
        color = COALESCE(?, color)
      WHERE id = ?
    `).run(name || null, icon || null, color || null, req.params.id);
    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE category (non-default only)
router.delete('/:id', (req, res, next) => {
  try {
    const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    if (!cat) return res.status(404).json({ error: 'Category not found' });
    if (cat.is_default) return res.status(400).json({ error: 'Cannot delete default categories' });
    // Null out references in transactions
    db.prepare('UPDATE transactions SET category_id = NULL WHERE category_id = ?').run(req.params.id);
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
