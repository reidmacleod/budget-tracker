import { useState, useEffect } from 'react';

const defaultForm = {
  date: new Date().toISOString().slice(0, 10),
  description: '',
  amount: '',
  type: 'expense',
  category_id: '',
  notes: '',
};

export default function TransactionModal({ isOpen, onClose, onSave, transaction, categories }) {
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (transaction) {
      setForm({
        date: transaction.date || defaultForm.date,
        description: transaction.description || '',
        amount: transaction.amount?.toString() || '',
        type: transaction.type || 'expense',
        category_id: transaction.category_id?.toString() || '',
        notes: transaction.notes || '',
      });
    } else {
      setForm(defaultForm);
    }
  }, [transaction, isOpen]);

  if (!isOpen) return null;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description.trim() || !form.amount || !form.date) return;
    setSaving(true);
    try {
      await onSave({
        ...form,
        amount: parseFloat(form.amount),
        category_id: form.category_id ? parseInt(form.category_id) : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const filteredCategories = categories?.filter((c) =>
    form.type === 'income' ? c.name === 'Salary/Income' || !c.name.match(/salary/i) : true
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg mx-4 border border-gray-700 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">
            {transaction ? 'Edit Transaction' : 'Add Transaction'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Type toggle */}
          <div>
            <label className="label">Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: 'expense' }))}
                className={`flex-1 py-2 rounded-lg font-medium text-sm transition-colors ${
                  form.type === 'expense'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                💸 Expense
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: 'income' }))}
                className={`flex-1 py-2 rounded-lg font-medium text-sm transition-colors ${
                  form.type === 'income'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                💰 Income
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date *</label>
              <input type="date" value={form.date} onChange={set('date')} required className="input" />
            </div>
            <div>
              <label className="label">Amount *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={set('amount')}
                required
                placeholder="0.00"
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="label">Description *</label>
            <input
              type="text"
              value={form.description}
              onChange={set('description')}
              required
              placeholder="What was this for?"
              className="input"
            />
          </div>

          <div>
            <label className="label">Category</label>
            <select value={form.category_id} onChange={set('category_id')} className="input">
              <option value="">— Select category —</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea
              value={form.notes}
              onChange={set('notes')}
              placeholder="Optional notes..."
              rows={2}
              className="input resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : transaction ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
