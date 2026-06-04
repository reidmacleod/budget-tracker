const handleResponse = async (res) => {
  if (!res.ok) {
    const text = await res.text();
    let msg = text;
    try { msg = JSON.parse(text).error || text; } catch {}
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json();
};

// Dashboard
export const dashboardApi = {
  get: () => fetch('/api/dashboard').then(handleResponse),
};

// Transactions
export const transactionsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ''))
    ).toString();
    return fetch(`/api/transactions${qs ? `?${qs}` : ''}`).then(handleResponse);
  },
  getSummary: () => fetch('/api/transactions/summary').then(handleResponse),
  getOne: (id) => fetch(`/api/transactions/${id}`).then(handleResponse),
  create: (data) =>
    fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
  update: (id, data) =>
    fetch(`/api/transactions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
  delete: (id) =>
    fetch(`/api/transactions/${id}`, { method: 'DELETE' }).then(handleResponse),
};

// Categories
export const categoriesApi = {
  getAll: () => fetch('/api/categories').then(handleResponse),
  create: (data) =>
    fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
  update: (id, data) =>
    fetch(`/api/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
  delete: (id) =>
    fetch(`/api/categories/${id}`, { method: 'DELETE' }).then(handleResponse),
};

// Goals
export const goalsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v != null))
    ).toString();
    return fetch(`/api/goals${qs ? `?${qs}` : ''}`).then(handleResponse);
  },
  upsert: (data) =>
    fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
  update: (id, data) =>
    fetch(`/api/goals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleResponse),
  delete: (id) =>
    fetch(`/api/goals/${id}`, { method: 'DELETE' }).then(handleResponse),
};

// Reports
export const reportsApi = {
  monthly: (month, year) =>
    fetch(`/api/reports/monthly?month=${month}&year=${year}`).then(handleResponse),
  ytd: (year) => fetch(`/api/reports/ytd?year=${year}`).then(handleResponse),
  comparison: () => fetch('/api/reports/comparison').then(handleResponse),
  topCategories: (month, year) =>
    fetch(`/api/reports/top-categories?month=${month}&year=${year}`).then(handleResponse),
  export: async (start, end) => {
    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end) params.set('end', end);
    const res = await fetch(`/api/reports/export?${params}`);
    if (!res.ok) throw new Error(`Export failed: HTTP ${res.status}`);
    return res.blob();
  },
};
