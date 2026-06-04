import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { categoriesApi } from '../api';
import ConfirmModal from '../components/ConfirmModal';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const ICON_OPTIONS = [
  '🏠','🍔','🚗','🎬','💊','🛍️','⚡','💰','🏦','📦',
  '✈️','🎮','📚','🐾','💇','🍺','☕','🎵','🏋️','🧹',
];

const DEFAULT_FORM = { name: '', icon: '📦', color: '#6b7280' };

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editCat, setEditCat] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () =>
    categoriesApi.getAll()
      .then(setCategories)
      .catch(() => toast.error('Failed to load categories'))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const openEdit = (cat) => {
    setEditCat(cat);
    setForm({ name: cat.name, icon: cat.icon || '📦', color: cat.color || '#6b7280' });
    setShowForm(true);
  };

  const openAdd = () => {
    setEditCat(null);
    setForm(DEFAULT_FORM);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editCat) {
        await categoriesApi.update(editCat.id, form);
        toast.success('Category updated');
      } else {
        await categoriesApi.create(form);
        toast.success('Category created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await categoriesApi.delete(confirmDelete.id);
      toast.success('Category deleted');
      setConfirmDelete(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Categories</h1>
        <button onClick={openAdd} className="btn-primary">+ Add Category</button>
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <div className="card">
          <h2 className="text-base font-semibold text-white mb-4">
            {editCat ? 'Edit Category' : 'New Category'}
          </h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  placeholder="Category name"
                  className="input"
                />
              </div>
              <div>
                <label className="label">Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.color}
                    onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                    className="w-10 h-10 rounded border border-gray-600 bg-gray-700 cursor-pointer"
                  />
                  <span className="text-sm text-gray-400">{form.color}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="label">Icon</label>
              <div className="flex flex-wrap gap-2">
                {ICON_OPTIONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, icon }))}
                    className={`text-xl p-2 rounded-lg transition-colors ${
                      form.icon === icon
                        ? 'bg-blue-600 ring-2 ring-blue-400'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving...' : editCat ? 'Save Changes' : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Categories grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="bg-gray-700 rounded-xl h-32 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="card relative group flex flex-col items-center text-center p-4 gap-2"
              style={{ borderTop: `3px solid ${cat.color || '#6b7280'}` }}
            >
              <span className="text-3xl">{cat.icon}</span>
              <p className="text-sm font-semibold text-white leading-tight">{cat.name}</p>
              <p className="text-xs text-gray-400">Spent this month</p>
              <p className="text-sm font-bold" style={{ color: cat.color || '#9ca3af' }}>
                {fmt(cat.month_spent)}
              </p>

              {/* Actions */}
              <div className="absolute top-2 right-2 hidden group-hover:flex gap-1">
                <button
                  onClick={() => openEdit(cat)}
                  className="text-xs bg-gray-700 hover:bg-gray-600 text-blue-400 px-2 py-1 rounded transition-colors"
                  title="Edit"
                >
                  ✏️
                </button>
                {!cat.is_default && (
                  <button
                    onClick={() => setConfirmDelete(cat)}
                    className="text-xs bg-gray-700 hover:bg-gray-600 text-red-400 px-2 py-1 rounded transition-colors"
                    title="Delete"
                  >
                    🗑️
                  </button>
                )}
              </div>

              {cat.is_default && (
                <span className="text-xs text-gray-600 absolute bottom-1 right-2">default</span>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmDelete}
        title="Delete Category"
        message={`Delete "${confirmDelete?.name}"? Transactions in this category will become uncategorized.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
