import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { reportsApi } from '../api';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const tooltipStyle = {
  contentStyle: { backgroundColor: '#1f2937', border: '1px solid #374151', color: '#f9fafb', borderRadius: '8px' },
  labelStyle: { color: '#9ca3af' },
};

function Section({ title, children }) {
  return (
    <div className="card space-y-4">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      {children}
    </div>
  );
}

export default function Reports() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [monthly, setMonthly] = useState(null);
  const [ytd, setYtd] = useState(null);
  const [comparison, setComparison] = useState([]);
  const [topCats, setTopCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exportStart, setExportStart] = useState('');
  const [exportEnd, setExportEnd] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      reportsApi.monthly(month, year),
      reportsApi.ytd(year),
      reportsApi.comparison(),
      reportsApi.topCategories(month, year),
    ])
      .then(([m, y, c, t]) => {
        setMonthly(m);
        setYtd(y);
        setComparison(c);
        setTopCats(t);
      })
      .catch(() => toast.error('Failed to load reports'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [month, year]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await reportsApi.export(exportStart || undefined, exportEnd || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions-${exportStart || 'all'}-${exportEnd || 'all'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch (err) {
      toast.error('Export failed: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const changeMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
  };

  const monthLabel = new Date(year, month - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-white">Reports</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => changeMonth(-1)} className="btn-secondary px-3">‹</button>
          <span className="text-white font-medium min-w-[140px] text-center">{monthLabel}</span>
          <button onClick={() => changeMonth(1)} className="btn-secondary px-3">›</button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-700 rounded-xl h-48 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Monthly breakdown table */}
          <Section title={`Monthly Breakdown — ${monthLabel}`}>
            {monthly?.categories.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No data for this month</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-2 pr-4 text-gray-400 font-medium">Category</th>
                        <th className="text-right py-2 px-4 text-gray-400 font-medium">Income</th>
                        <th className="text-right py-2 px-4 text-gray-400 font-medium">Expenses</th>
                        <th className="text-right py-2 pl-4 text-gray-400 font-medium">Txns</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthly?.categories.map((cat) => (
                        <tr key={cat.category} className="border-b border-gray-700/50 hover:bg-gray-750">
                          <td className="py-2 pr-4">
                            <span className="mr-2">{cat.icon}</span>
                            <span
                              className="font-medium"
                              style={{ color: cat.color || '#d1d5db' }}
                            >
                              {cat.category}
                            </span>
                          </td>
                          <td className="py-2 px-4 text-right text-green-400">
                            {cat.income > 0 ? fmt(cat.income) : '—'}
                          </td>
                          <td className="py-2 px-4 text-right text-red-400">
                            {cat.expenses > 0 ? fmt(cat.expenses) : '—'}
                          </td>
                          <td className="py-2 pl-4 text-right text-gray-400">{cat.transaction_count}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-600 font-semibold">
                        <td className="py-2 pr-4 text-gray-200">Total</td>
                        <td className="py-2 px-4 text-right text-green-400">{fmt(monthly?.totals.total_income)}</td>
                        <td className="py-2 px-4 text-right text-red-400">{fmt(monthly?.totals.total_expenses)}</td>
                        <td className="py-2 pl-4 text-right text-gray-400">
                          {monthly?.categories.reduce((s, c) => s + c.transaction_count, 0)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <div className="flex gap-4 pt-2 text-sm">
                  <div className="flex-1 bg-green-900/20 border border-green-800/30 rounded-lg p-3 text-center">
                    <p className="text-gray-400 text-xs">Net</p>
                    <p className={`font-bold text-lg ${
                      (monthly?.totals.total_income - monthly?.totals.total_expenses) >= 0
                        ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {fmt((monthly?.totals.total_income || 0) - (monthly?.totals.total_expenses || 0))}
                    </p>
                  </div>
                </div>
              </>
            )}
          </Section>

          {/* Year-to-date */}
          <Section title={`Year-to-Date ${year}`}>
            {ytd?.months.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No data for {year}</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-green-900/20 border border-green-800/30 rounded-lg p-4 text-center">
                    <p className="text-gray-400 text-sm">Total Income</p>
                    <p className="text-2xl font-bold text-green-400 mt-1">{fmt(ytd?.totals.total_income)}</p>
                  </div>
                  <div className="bg-red-900/20 border border-red-800/30 rounded-lg p-4 text-center">
                    <p className="text-gray-400 text-sm">Total Expenses</p>
                    <p className="text-2xl font-bold text-red-400 mt-1">{fmt(ytd?.totals.total_expenses)}</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-2 pr-4 text-gray-400 font-medium">Month</th>
                        <th className="text-right py-2 px-4 text-gray-400 font-medium">Income</th>
                        <th className="text-right py-2 px-4 text-gray-400 font-medium">Expenses</th>
                        <th className="text-right py-2 pl-4 text-gray-400 font-medium">Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ytd?.months.map((m) => {
                        const net = m.income - m.expenses;
                        return (
                          <tr key={m.month} className="border-b border-gray-700/50 hover:bg-gray-750">
                            <td className="py-2 pr-4 font-medium text-gray-200">{m.label}</td>
                            <td className="py-2 px-4 text-right text-green-400">{fmt(m.income)}</td>
                            <td className="py-2 px-4 text-right text-red-400">{fmt(m.expenses)}</td>
                            <td className={`py-2 pl-4 text-right font-semibold ${net >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                              {fmt(net)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Section>

          {/* 6-month comparison chart */}
          <Section title="Income vs Expenses (6 months)">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={comparison} barCategoryGap="25%">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="label" stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={(v) => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`} />
                <Tooltip {...tooltipStyle} formatter={(val) => fmt(val)} />
                <Legend formatter={(v) => <span style={{ color: '#d1d5db', fontSize: '12px', textTransform: 'capitalize' }}>{v}</span>} />
                <Bar dataKey="income" name="Income" fill="#4ade80" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Section>

          {/* Top spending categories */}
          <Section title={`Top Spending Categories — ${monthLabel}`}>
            {topCats.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No expense data this month</p>
            ) : (
              <div className="space-y-3">
                {topCats.map((cat, i) => {
                  const maxVal = topCats[0].total;
                  const pct = maxVal > 0 ? (cat.total / maxVal) * 100 : 0;
                  return (
                    <div key={cat.name} className="flex items-center gap-3">
                      <span className="text-sm font-bold text-gray-500 w-5">{i + 1}</span>
                      <span className="text-lg">{cat.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-200">{cat.name}</span>
                          <span className="text-red-400 font-semibold">{fmt(cat.total)}</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <div
                            className="h-2 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, backgroundColor: cat.color || '#6366f1' }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {/* CSV Export */}
          <Section title="Export Data">
            <p className="text-sm text-gray-400">Download transactions as a CSV file for any date range.</p>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="label">From date</label>
                <input
                  type="date"
                  value={exportStart}
                  onChange={(e) => setExportStart(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="label">To date</label>
                <input
                  type="date"
                  value={exportEnd}
                  onChange={(e) => setExportEnd(e.target.value)}
                  className="input"
                />
              </div>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="btn-primary"
              >
                {exporting ? 'Exporting...' : '⬇ Export CSV'}
              </button>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
