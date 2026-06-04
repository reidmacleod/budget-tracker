import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { transactionsApi, categoriesApi } from '../api';
import TransactionModal from '../components/TransactionModal';
import ConfirmModal from '../components/ConfirmModal';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const SORT_OPTIONS = [
  { value: 'date', label: 'Date' },
  { value: 'amount', label: 'Amount' },
  { value: 'description', label: 'Description' },
  { value: 'category_name', label: 'Category' },
];

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ start: '', end: '', category_id: '', type: '' });
  const [sort, setSort] = useState({ sort: 'date', order: 'desc' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const searchTimer = useRef(null);

  const loadTransactions = useCallback(async (search = searchTerm) => {
    try {
      const data = await transactionsApi.getAll({
        ...filters,
        search: search || undefined,
        ...sort,
      });
      setTransactions(data);
    } catch (e) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [filters, sort, searchTerm]);

  useEffect(() => {
    categoriesApi.getAll().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    loadTransactions();
  }, [filters, sort]);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => loadTransactions(val), 300);
  };

  const handleSave = async (formData) => {
    try {
      if (editingTx) {
        await transactionsApi.update(editingTx.id, formData);
        toast.success('Transaction updated');
      } else {
        await transactionsApi.create(formData);
        toast.success('Transaction added');
      }
      loadTransactions();
    } catch (e) {
      toast.error(e.message);
      throw e;
    }
  };

  const handleDelete = async () => {
    try {
      await transactionsApi.delete(confirmDelete.id);
      toast.success('Transaction deleted');
      setConfirmDelete(null);
      loadTransactions();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const toggleSort = (col) => {
    setSort((prev) =>
      prev.sort === col
        ? { sort: col, order: prev.order === 'asc' ? 'desc' : 'asc' }
        : { sort: col, order: 'desc' }
    );
  };

  const SortIcon = ({ col }) => {
    if (sort.sort !== col) return <span className="text-gray-600 ml-1">↕</span>;
    return <span className="text-blue-400 ml-1">{sort.order === 'asc' ? '↑' : '↓'}</span>;
  };

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Transactions</h1>
        <button
          onClick={() => { setEditingTx(null); setModalOpen(true); }}
          className="btn-primary"
        >
          + Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label">Search</label>
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearch}
              placeholder="Search description..."
              className="input"
            />
          </div>
          <div>
            <label className="label">Category</label>
            <select value={filters.category_id} onChange={setFilter('category_id')} className="input">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Type</label>
            <select value={filters.type} onChange={setFilter('type')} className="input">
              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
          <div>
            <label className="label">Sort by</label>
            <div className="flex gap-2">
              <select
                value={sort.sort}
                onChange={(e) => setSort((s) => ({ ...s, sort: e.target.value }))}
                className="input"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <button
                onClick={() => setSort((s) => ({ ...s, order: s.order === 'asc' ? 'desc' : 'asc' }))}
                className="btn-secondary px-3 flex-shrink-0"
                title={sort.order === 'asc' ? 'Ascending' : 'Descending'}
              >
                {sort.order === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">From date</label>
            <input type="date" value={filters.start} onChange={setFilter('start')} className="input" />
          </div>
          <div>
            <label className="label">To date</label>
            <input type="date" value={filters.end} onChange={setFilter('end')} className="input" />
          </div>
        </div>
        {(filters.start || filters.end || filters.category_id || filters.type || searchTerm) && (
          <button
            onClick={() => {
              setFilters({ start: '', end: '', category_id: '', type: '' });
              setSearchTerm('');
            }}
            className="text-sm text-blue-400 hover:text-blue-300"
          >
            × Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-gray-400">No transactions found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-750">
                  <th
                    className="text-left px-4 py-3 text-gray-400 font-medium cursor-pointer hover:text-white"
                    onClick={() => toggleSort('date')}
                  >
                    Date <SortIcon col="date" />
                  </th>
                  <th
                    className="text-left px-4 py-3 text-gray-400 font-medium cursor-pointer hover:text-white"
                    onClick={() => toggleSort('description')}
                  >
                    Description <SortIcon col="description" />
                  </th>
                  <th
                    className="text-left px-4 py-3 text-gray-400 font-medium cursor-pointer hover:text-white hidden sm:table-cell"
                    onClick={() => toggleSort('category_name')}
                  >
                    Category <SortIcon col="category_name" />
                  </th>
                  <th
                    className="text-right px-4 py-3 text-gray-400 font-medium cursor-pointer hover:text-white"
                    onClick={() => toggleSort('amount')}
                  >
                    Amount <SortIcon col="amount" />
                  </th>
                  <th className="text-left px-4 py-3 text-gray-400 font-medium hidden lg:table-cell">Notes</th>
                  <th className="px-4 py-3 text-gray-400 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx, i) => (
                  <tr
                    key={tx.id}
                    className={`border-b border-gray-700/50 hover:bg-gray-750 transition-colors ${
                      i % 2 === 0 ? '' : 'bg-gray-800/50'
                    }`}
                  >
                    <td className="px-4 py-3 text-gray-300 whitespace-nowrap">{tx.date}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span>{tx.category_icon || (tx.type === 'income' ? '💰' : '💸')}</span>
                        <span className="text-gray-100 font-medium truncate max-w-[160px]">
                          {tx.description}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      {tx.category_name ? (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                          style={{ backgroundColor: `${tx.category_color}22`, color: tx.category_color }}
                        >
                          {tx.category_name}
                        </span>
                      ) : (
                        <span className="text-gray-500 text-xs">Uncategorized</span>
                      )}
                    </td>
                    <td className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${
                      tx.type === 'income' ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs hidden lg:table-cell max-w-[160px] truncate">
                      {tx.notes || '—'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => { setEditingTx(tx); setModalOpen(true); }}
                        className="text-blue-400 hover:text-blue-300 text-xs font-medium mr-3 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setConfirmDelete(tx)}
                        className="text-red-400 hover:text-red-300 text-xs font-medium transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && transactions.length > 0 && (
          <div className="px-4 py-3 border-t border-gray-700 text-xs text-gray-400">
            {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTx(null); }}
        onSave={handleSave}
        transaction={editingTx}
        categories={categories}
      />

      <ConfirmModal
        isOpen={!!confirmDelete}
        title="Delete Transaction"
        message={`Delete "${confirmDelete?.description}" (${fmt(confirmDelete?.amount)})?`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
