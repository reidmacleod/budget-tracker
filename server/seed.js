const db = require('./db');

console.log('Seeding database...');

// Clear existing transaction and goal data
db.prepare('DELETE FROM transactions').run();
db.prepare('DELETE FROM budget_goals').run();

// Get category IDs
const cats = db.prepare('SELECT id, name FROM categories').all();
const catId = (name) => cats.find((c) => c.name === name)?.id;

const HOUSING      = catId('Housing');
const FOOD         = catId('Food & Dining');
const TRANSPORT    = catId('Transport');
const ENTERTAINMENT = catId('Entertainment');
const HEALTHCARE   = catId('Healthcare');
const SHOPPING     = catId('Shopping');
const UTILITIES    = catId('Utilities');
const SALARY       = catId('Salary/Income');
const SAVINGS      = catId('Savings');
const OTHER        = catId('Other');

const d = (year, month, day) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

const insertTx = db.prepare(`
  INSERT INTO transactions (date, description, amount, type, category_id, notes)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const insertGoal = db.prepare(`
  INSERT OR REPLACE INTO budget_goals (category_id, monthly_limit, month, year)
  VALUES (?, ?, ?, ?)
`);

const seedAll = db.transaction(() => {
  // ===== JANUARY 2026 =====
  // Income
  insertTx.run(d(2026,1,1),  'Salary Deposit',        3200,  'income',  SALARY, 'Biweekly paycheck');
  insertTx.run(d(2026,1,15), 'Salary Deposit',        3200,  'income',  SALARY, 'Biweekly paycheck');
  insertTx.run(d(2026,1,20), 'Freelance Payment',     450,   'income',  OTHER,  'Web design project');

  // Housing
  insertTx.run(d(2026,1,1),  'Monthly Rent',          1850,  'expense', HOUSING, 'January rent');
  insertTx.run(d(2026,1,5),  'Internet Bill',         65,    'expense', UTILITIES, 'Xfinity');
  insertTx.run(d(2026,1,8),  'Electric Bill',         98,    'expense', UTILITIES, null);
  insertTx.run(d(2026,1,15), 'Phone Bill',            45,    'expense', UTILITIES, null);

  // Food
  insertTx.run(d(2026,1,3),  'Grocery Store',         87.42, 'expense', FOOD, null);
  insertTx.run(d(2026,1,9),  'Grocery Store',         112.18,'expense', FOOD, null);
  insertTx.run(d(2026,1,16), 'Grocery Store',         74.55, 'expense', FOOD, null);
  insertTx.run(d(2026,1,24), 'Grocery Store',         91.30, 'expense', FOOD, null);
  insertTx.run(d(2026,1,6),  'Chipotle',              14.85, 'expense', FOOD, null);
  insertTx.run(d(2026,1,11), 'Pizza Night',           32.50, 'expense', FOOD, 'Dinner with friends');
  insertTx.run(d(2026,1,17), 'Coffee Shop',           6.75,  'expense', FOOD, null);
  insertTx.run(d(2026,1,22), 'Restaurant Dinner',     58.40, 'expense', FOOD, 'Date night');
  insertTx.run(d(2026,1,28), 'Sushi Bar',             42.00, 'expense', FOOD, null);

  // Transport
  insertTx.run(d(2026,1,2),  'Gas Station',           48.20, 'expense', TRANSPORT, null);
  insertTx.run(d(2026,1,14), 'Gas Station',           52.10, 'expense', TRANSPORT, null);
  insertTx.run(d(2026,1,7),  'Car Insurance',         180,   'expense', TRANSPORT, 'Monthly premium');
  insertTx.run(d(2026,1,19), 'Uber Ride',             12.50, 'expense', TRANSPORT, null);

  // Entertainment
  insertTx.run(d(2026,1,10), 'Netflix',               15.99, 'expense', ENTERTAINMENT, null);
  insertTx.run(d(2026,1,10), 'Spotify',               9.99,  'expense', ENTERTAINMENT, null);
  insertTx.run(d(2026,1,18), 'Movie Tickets',         28.50, 'expense', ENTERTAINMENT, '2 tickets');
  insertTx.run(d(2026,1,25), 'Video Game',            59.99, 'expense', ENTERTAINMENT, 'PS5 game');

  // Healthcare
  insertTx.run(d(2026,1,13), 'Doctor Copay',          30,    'expense', HEALTHCARE, null);
  insertTx.run(d(2026,1,20), 'Pharmacy',              24.80, 'expense', HEALTHCARE, null);

  // Shopping
  insertTx.run(d(2026,1,12), 'Amazon Purchase',       67.99, 'expense', SHOPPING, 'Household items');
  insertTx.run(d(2026,1,23), 'Clothing Store',        145.50,'expense', SHOPPING, 'Winter sale');

  // Savings
  insertTx.run(d(2026,1,1),  'Savings Transfer',      400,   'expense', SAVINGS, 'Monthly savings goal');

  // ===== FEBRUARY 2026 =====
  insertTx.run(d(2026,2,1),  'Salary Deposit',        3200,  'income',  SALARY, 'Biweekly paycheck');
  insertTx.run(d(2026,2,15), 'Salary Deposit',        3200,  'income',  SALARY, 'Biweekly paycheck');

  insertTx.run(d(2026,2,1),  'Monthly Rent',          1850,  'expense', HOUSING, 'February rent');
  insertTx.run(d(2026,2,5),  'Internet Bill',         65,    'expense', UTILITIES, null);
  insertTx.run(d(2026,2,8),  'Electric Bill',         107,   'expense', UTILITIES, 'Cold month spike');
  insertTx.run(d(2026,2,15), 'Phone Bill',            45,    'expense', UTILITIES, null);

  insertTx.run(d(2026,2,2),  'Grocery Store',         95.60, 'expense', FOOD, null);
  insertTx.run(d(2026,2,8),  'Grocery Store',         83.44, 'expense', FOOD, null);
  insertTx.run(d(2026,2,15), 'Grocery Store',         101.22,'expense', FOOD, null);
  insertTx.run(d(2026,2,22), 'Grocery Store',         78.90, 'expense', FOOD, null);
  insertTx.run(d(2026,2,4),  'Breakfast Cafe',        11.25, 'expense', FOOD, null);
  insertTx.run(d(2026,2,14), "Valentine's Dinner",    112.80,'expense', FOOD, 'Special dinner out');
  insertTx.run(d(2026,2,19), 'Burrito Place',         13.50, 'expense', FOOD, null);
  insertTx.run(d(2026,2,25), 'Thai Restaurant',       44.00, 'expense', FOOD, null);

  insertTx.run(d(2026,2,3),  'Gas Station',           50.40, 'expense', TRANSPORT, null);
  insertTx.run(d(2026,2,17), 'Gas Station',           46.80, 'expense', TRANSPORT, null);
  insertTx.run(d(2026,2,7),  'Car Insurance',         180,   'expense', TRANSPORT, 'Monthly premium');

  insertTx.run(d(2026,2,10), 'Netflix',               15.99, 'expense', ENTERTAINMENT, null);
  insertTx.run(d(2026,2,10), 'Spotify',               9.99,  'expense', ENTERTAINMENT, null);
  insertTx.run(d(2026,2,21), 'Concert Tickets',       85.00, 'expense', ENTERTAINMENT, '2 tickets');

  insertTx.run(d(2026,2,12), 'Eye Doctor',            150,   'expense', HEALTHCARE, 'Annual checkup + glasses');
  insertTx.run(d(2026,2,26), 'Pharmacy',              18.50, 'expense', HEALTHCARE, null);

  insertTx.run(d(2026,2,9),  'Online Shopping',       89.99, 'expense', SHOPPING, 'Electronics accessory');
  insertTx.run(d(2026,2,18), 'Book Store',            42.00, 'expense', SHOPPING, '3 books');

  insertTx.run(d(2026,2,1),  'Savings Transfer',      400,   'expense', SAVINGS, 'Monthly savings goal');

  // ===== MARCH 2026 =====
  insertTx.run(d(2026,3,1),  'Salary Deposit',        3200,  'income',  SALARY, 'Biweekly paycheck');
  insertTx.run(d(2026,3,15), 'Salary Deposit',        3200,  'income',  SALARY, 'Biweekly paycheck');
  insertTx.run(d(2026,3,10), 'Tax Refund',            720,   'income',  OTHER,  'Federal tax refund');

  insertTx.run(d(2026,3,1),  'Monthly Rent',          1850,  'expense', HOUSING, 'March rent');
  insertTx.run(d(2026,3,5),  'Internet Bill',         65,    'expense', UTILITIES, null);
  insertTx.run(d(2026,3,8),  'Electric Bill',         88,    'expense', UTILITIES, 'Warmer month');
  insertTx.run(d(2026,3,15), 'Phone Bill',            45,    'expense', UTILITIES, null);

  insertTx.run(d(2026,3,3),  'Grocery Store',         104.30,'expense', FOOD, null);
  insertTx.run(d(2026,3,10), 'Grocery Store',         88.75, 'expense', FOOD, null);
  insertTx.run(d(2026,3,17), 'Grocery Store',         96.20, 'expense', FOOD, null);
  insertTx.run(d(2026,3,24), 'Grocery Store',         72.15, 'expense', FOOD, null);
  insertTx.run(d(2026,3,6),  'Coffee Shop',           8.50,  'expense', FOOD, null);
  insertTx.run(d(2026,3,13), 'Italian Restaurant',    67.80, 'expense', FOOD, 'Birthday dinner');
  insertTx.run(d(2026,3,20), 'Fast Food',             15.20, 'expense', FOOD, null);
  insertTx.run(d(2026,3,28), 'BBQ Restaurant',        52.40, 'expense', FOOD, null);

  insertTx.run(d(2026,3,4),  'Gas Station',           53.80, 'expense', TRANSPORT, null);
  insertTx.run(d(2026,3,18), 'Gas Station',           49.20, 'expense', TRANSPORT, null);
  insertTx.run(d(2026,3,7),  'Car Insurance',         180,   'expense', TRANSPORT, 'Monthly premium');
  insertTx.run(d(2026,3,22), 'Car Wash',              18,    'expense', TRANSPORT, null);

  insertTx.run(d(2026,3,10), 'Netflix',               15.99, 'expense', ENTERTAINMENT, null);
  insertTx.run(d(2026,3,10), 'Spotify',               9.99,  'expense', ENTERTAINMENT, null);
  insertTx.run(d(2026,3,14), 'Theater Tickets',       54.00, 'expense', ENTERTAINMENT, '2 tickets');
  insertTx.run(d(2026,3,27), 'Sports Bar',            38.50, 'expense', ENTERTAINMENT, 'Game night');

  insertTx.run(d(2026,3,11), 'Medical Copay',         30,    'expense', HEALTHCARE, null);

  insertTx.run(d(2026,3,8),  'Clothing Store',        220,   'expense', SHOPPING, 'Spring wardrobe');
  insertTx.run(d(2026,3,19), 'Home Goods Store',      76.40, 'expense', SHOPPING, null);

  insertTx.run(d(2026,3,1),  'Savings Transfer',      500,   'expense', SAVINGS, 'Boosted savings this month');

  // ===== BUDGET GOALS =====
  const goalMonths = [
    { month: 1, year: 2026 },
    { month: 2, year: 2026 },
    { month: 3, year: 2026 },
  ];

  const goalLimits = [
    [HOUSING,       2000],
    [FOOD,           600],
    [TRANSPORT,      350],
    [ENTERTAINMENT,  150],
    [HEALTHCARE,     100],
    [SHOPPING,       200],
    [UTILITIES,      250],
    [SAVINGS,        400],
    [OTHER,          100],
  ];

  for (const { month, year } of goalMonths) {
    for (const [catId, limit] of goalLimits) {
      if (catId) insertGoal.run(catId, limit, month, year);
    }
    // Overall monthly goal (category_id = null)
    insertGoal.run(null, 4500, month, year);
  }
});

seedAll();
console.log('Seed complete! Database populated with 3 months of sample data.');
