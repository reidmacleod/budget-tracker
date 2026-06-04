const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = path.join(__dirname, 'budget.db');

let raw;
try {
  raw = new DatabaseSync(DB_PATH);
} catch (err) {
  console.error('Failed to open database:', err.message);
  process.exit(1);
}

raw.exec('PRAGMA journal_mode = WAL');
raw.exec('PRAGMA foreign_keys = ON');

// Compatibility wrapper — mimics better-sqlite3 API so routes need no changes.
// Key differences from better-sqlite3 that we paper over:
//   1. node:sqlite returns INTEGER columns as BigInt by default → setReadBigInts(false)
//   2. run() always returns lastInsertRowid as BigInt → convert to Number
//   3. No db.pragma() method → use db.exec('PRAGMA ...')
//   4. No db.transaction() helper → implement manually
const db = {
  prepare(sql) {
    const stmt = raw.prepare(sql);
    stmt.setReadBigInts(false);

    // Wrap run() to convert BigInt lastInsertRowid to Number
    const originalRun = stmt.run.bind(stmt);
    stmt.run = (...args) => {
      const result = originalRun(...args);
      return {
        changes: Number(result.changes),
        lastInsertRowid: Number(result.lastInsertRowid),
      };
    };

    return stmt;
  },

  exec(sql) {
    return raw.exec(sql);
  },

  // Matches better-sqlite3's db.transaction(fn) — returns a callable wrapper
  transaction(fn) {
    return (...args) => {
      raw.exec('BEGIN');
      try {
        const result = fn(...args);
        raw.exec('COMMIT');
        return result;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    };
  },
};

// Schema
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      is_default INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense')),
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS budget_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
      monthly_limit REAL NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      UNIQUE(category_id, month, year)
    );
  `);
} catch (err) {
  console.error('Failed to initialize schema:', err.message);
  process.exit(1);
}

// Seed default categories if table is empty
const count = db.prepare('SELECT COUNT(*) as c FROM categories').get();
if (count.c === 0) {
  const insertCat = db.prepare(
    'INSERT INTO categories (name, icon, color, is_default) VALUES (?, ?, ?, 1)'
  );
  const defaults = [
    ['Housing',       '🏠', '#6366f1'],
    ['Food & Dining', '🍔', '#f59e0b'],
    ['Transport',     '🚗', '#3b82f6'],
    ['Entertainment', '🎬', '#8b5cf6'],
    ['Healthcare',    '💊', '#ec4899'],
    ['Shopping',      '🛍️',  '#f97316'],
    ['Utilities',     '⚡', '#14b8a6'],
    ['Salary/Income', '💰', '#22c55e'],
    ['Savings',       '🏦', '#0ea5e9'],
    ['Other',         '📦', '#6b7280'],
  ];
  const insertMany = db.transaction((cats) => {
    for (const [name, icon, color] of cats) insertCat.run(name, icon, color);
  });
  insertMany(defaults);
}

module.exports = db;
