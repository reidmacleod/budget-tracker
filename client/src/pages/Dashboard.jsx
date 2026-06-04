import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { dashboardApi } from '../api';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const tooltipStyle = {
  contentStyle: { backgroundColor: '#1f2937', border: '1px solid #374151', color: '#f9fafb', borderRadius: '8px' },
  labelStyle: { color: '#9ca3af' },
};

function StatCard({ label, value, sub, color = 'text-white' }) {
  return (
    <div className="card">
      <p className="text-sm text-gray-400 font-medium">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}

function Skeleton({ className = '' }) {
  return <div className={`bg-gray-700 rounded animate-pulse ${className}`} />;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    dashboardApi.get()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return (
      <div className="card text-red-400">
        <p className="font-semibold">Failed to load dashboard</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const { monthTotals, monthlyData, byCategory, recent } = data;
  const remaining = monthTotals.remaining;
  const savingsRate = monthTotals.savings_rate;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Dashboard</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Income"
          value={fmt(monthTotals.total_income)}
          color="text-green-400"
        />
        <StatCard
          label="Total Expenses"
          value={fmt(monthTotals.total_expenses)}
          color="text-red-400"
        />
        <StatCard
          label="Remaining Budget"
          value={fmt(remaining)}
          color={remaining >= 0 ? 'text-blue-400' : 'text-red-400'}
        />
        <StatCard
          label="Savings Rate"
          value={`${savingsRate.toFixed(1)}%`}
          sub="of income saved"
          color={savingsRate >= 20 ? 'text-green-400' : savingsRate >= 10 ? 'text-yellow-400' : 'text-red-400'}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by category donut */}
        <div className="card">
          <h2 className="text-base font-semibold text-white mb-4">Spending by Category</h2>
          {byCategory.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-12">No expense data this month</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {byCategory.map((entry, i) => (
                    <Cell key={entry.name} fill={entry.color || `hsl(${i * 36}, 70%, 60%)`} />
                  ))}
                </Pie>
                <Tooltip
                  {...tooltipStyle}
                  formatter={(val) => [fmt(val), 'Spent']}
                />
                <Legend
                  formatter={(value) => <span style={{ color: '#d1d5db', fontSize: '12px' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Income vs Expenses bar chart */}
        <div className="card">
          <h2 className="text-base font-semibold text-white mb-4">Income vs Expenses (6 months)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyData} barCategoryGap="25%">
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
              <XAxis dataKey="label" stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={(v) => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`} />
              <Tooltip {...tooltipStyle} formatter={(val) => fmt(val)} />
              <Legend formatter={(v) => <span style={{ color: '#d1d5db', fontSize: '12px', textTransform: 'capitalize' }}>{v}</span>} />
              <Bar dataKey="income" name="Income" fill="#4ade80" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Recent Transactions</h2>
          <Link to="/transactions" className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
            View all →
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">No transactions yet</p>
        ) : (
          <div className="space-y-2">
            {recent.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-gray-750 hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl flex-shrink-0">
                    {tx.category_icon || (tx.type === 'income' ? '💰' : '💸')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-100 truncate">{tx.description}</p>
                    <p className="text-xs text-gray-400">
                      {tx.category_name || 'Uncategorized'} · {tx.date}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-semibold flex-shrink-0 ml-4 ${tx.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                  {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
