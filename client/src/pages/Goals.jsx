import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { goalsApi, categoriesApi } from '../api';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const progressColor = (pct) => {
  const colorMap = {
    green: 'bg-green-400',
    yellow: 'bg-yellow-400',
    red: 'bg-red-500',
  };
  if (pct >= 90) return colorMap.red;
  if (pct >= 75) return colorMap.yellow;
  return colorMap.green;
};

const progressTextColor = (pct) => {
  if (pct >= 90) return 'text-red-400';
  if (pct >= 75) return 'text-yellow-400';
  return 'text-green-400';
};

export default function Goals() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [goalsData, setGoalsData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editGoal, setEditGoal] = useState(null); // { category_id, monthly_limit }
  const [newGoalCat, setNewGoalCat] = useState('');
  const [newGoalLimit, setNewGoalLimit] = useState('');
  const [overallLimit, setOverallLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      goalsApi.getAll({ month, year }),
      categoriesApi.getAll(),
    ])
      .then(([gData, cats]) => {
        setGoalsData(gData);
        setCategories(cats);
        setOverallLimit(gData.overall?.monthly_limit?.toString() || '');
      })
      .catch(() => toast.error('Failed to load goals'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [month, year]);

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (!newGoalCat || !newGoalLimit) return;
    setSaving(true);
    try {
      await goalsApi.upsert({ category_id: parseInt(newGoalCat), monthly_limit: parseFloat(newGoalLimit), month, year });
      toast.success('Goal saved');
      setNewGoalCat('');
      setNewGoalLimit('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverall = async (e) => {
    e.preventDefault();
    if (!overallLimit) return;
    setSaving(true);
    try {
      await goalsApi.upsert({ category_id: null, monthly_limit: parseFloat(overallLimit), month, year });
      toast.success('Overall budget goal saved');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleInlineEdit = async (goal, newLimit) => {
    try {
      await goalsApi.update(goal.id, { monthly_limit: parseFloat(newLimit) });
      toast.success('Goal updated');
      setEditGoal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteGoal = async (goal) => {
    try {
      await goalsApi.delete(goal.id);
      toast.success('Goal removed');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const existingCatIds = new Set(goalsData?.goals.map((g) => g.category_id));
  const availableCats = categories.filter((c) => !existingCatIds.has(c.id));

  const totalSpent = goalsData?.goals.reduce((sum, g) => sum + (g.current_spent || 0), 0) || 0;
  const overallPct = goalsData?.overall
    ? Math.min((totalSpent / goalsData.overall.monthly_limit) * 100, 100)
    : null;

  // Month navigation
  const changeMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
  };

  const monthLabel = new Date(year, month - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-white">Budget Goals</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => changeMonth(-1)} className="btn-secondary px-3">‹</button>
          <span className="text-white font-medium min-w-[140px] text-center">{monthLabel}</span>
          <button onClick={() => changeMonth(1)} className="btn-secondary px-3">›</button>
          {!isCurrentMonth && (
            <button
              onClick={() => { setMonth(now.getMonth() + 1); setYear(now.getFullYear()); }}
              className="text-xs text-blue-400 hover:text-blue-300 ml-1"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Overall budget */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-white">Overall Monthly Budget</h2>
          {overallPct !== null && overallPct >= 90 && (
            <span className="bg-red-900/50 text-red-400 text-xs font-bold px-2 py-1 rounded-full border border-red-800">
              ⚠️ Over Budget
            </span>
          )}
        </div>

        {goalsData?.overall ? (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">
                {fmt(totalSpent)} spent of {fmt(goalsData.overall.monthly_limit)}
              </span>
              <span className={`font-semibold ${progressTextColor(overallPct)}`}>
                {overallPct.toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all duration-500 ${progressColor(overallPct)}`}
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <p className="text-xs text-gray-400">
              {fmt(goalsData.overall.monthly_limit - totalSpent)} remaining
            </p>
          </div>
        ) : (
          <form onSubmit={handleSaveOverall} className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="label">Set monthly budget limit</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={overallLimit}
                onChange={(e) => setOverallLimit(e.target.value)}
                placeholder="e.g. 4500"
                className="input"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">Set</button>
          </form>
        )}

        {goalsData?.overall && (
          <form onSubmit={handleSaveOverall} className="flex gap-2 items-end mt-3">
            <div className="flex-1">
              <input
                type="number"
                min="1"
                step="0.01"
                value={overallLimit}
                onChange={(e) => setOverallLimit(e.target.value)}
                placeholder="Update limit..."
                className="input"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-secondary text-sm">Update</button>
          </form>
        )}
      </div>

      {/* Per-category goals */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-white">Category Goals</h2>

        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-gray-700 rounded-xl h-20 animate-pulse" />
            ))}
          </div>
        ) : goalsData?.goals.length === 0 ? (
          <div className="card text-center text-gray-400 py-8">
            No category goals set for this month yet.
          </div>
        ) : (
          <div className="space-y-3">
            {goalsData.goals.map((goal) => {
              const pct = goal.monthly_limit > 0
                ? Math.min((goal.current_spent / goal.monthly_limit) * 100, 100)
                : 0;
              const isOver = goal.current_spent > goal.monthly_limit;

              return (
                <div key={goal.id} className="card">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{goal.category_icon}</span>
                      <span className="font-medium text-white">{goal.category_name}</span>
                      {isOver && (
                        <span className="bg-red-900/50 text-red-400 text-xs font-bold px-2 py-0.5 rounded-full border border-red-800">
                          Over!
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditGoal(editGoal?.id === goal.id ? null : { ...goal, inputVal: goal.monthly_limit.toString() })}
                        className="text-xs text-blue-400 hover:text-blue-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteGoal(goal)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  {editGoal?.id === goal.id ? (
                    <div className="flex gap-2 mb-2">
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        value={editGoal.inputVal}
                        onChange={(e) => setEditGoal((g) => ({ ...g, inputVal: e.target.value }))}
                        className="input flex-1 text-sm py-1"
                        autoFocus
                      />
                      <button
                        onClick={() => handleInlineEdit(goal, editGoal.inputVal)}
                        className="btn-primary text-sm py-1 px-3"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditGoal(null)}
                        className="btn-secondary text-sm py-1 px-3"
                      >
                        ×
                      </button>
                    </div>
                  ) : null}

                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-gray-400">{fmt(goal.current_spent)} of {fmt(goal.monthly_limit)}</span>
                    <span className={`font-semibold ${progressTextColor(pct)}`}>{pct.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-500 ${progressColor(pct)}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {isOver
                      ? `${fmt(goal.current_spent - goal.monthly_limit)} over budget`
                      : `${fmt(goal.monthly_limit - goal.current_spent)} remaining`}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add new goal */}
      {availableCats.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-3">Add Category Goal</h3>
          <form onSubmit={handleSaveGoal} className="flex gap-2 flex-wrap">
            <select
              value={newGoalCat}
              onChange={(e) => setNewGoalCat(e.target.value)}
              className="input flex-1 min-w-[160px]"
            >
              <option value="">Select category...</option>
              {availableCats.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              step="0.01"
              value={newGoalLimit}
              onChange={(e) => setNewGoalLimit(e.target.value)}
              placeholder="Monthly limit"
              className="input flex-1 min-w-[120px]"
            />
            <button type="submit" disabled={saving || !newGoalCat || !newGoalLimit} className="btn-primary">
              Add Goal
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
