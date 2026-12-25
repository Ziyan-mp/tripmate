import { useEffect, useState } from 'react';
import { Wallet, Plus, Trash2, CheckSquare, Square, Briefcase } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEFAULT_PACKING = [
  'College ID Card (Mandatory)',
  'Formal / Smart-casual outfit for IV',
  'Comfortable walking shoes',
  'Power bank & charging cable',
  'Reusable water bottle',
  'Personal medicines & toiletries',
  'Notebook & pen for company Q&A',
];

export default function ExpensesPackingPage() {
  const { activeTripId } = useAuth();
  const { showToast } = useToast();

  const [expenses, setExpenses] = useState({ total: 0, items: [] });
  const [form, setForm] = useState({ description: '', category: 'Food', amount: '' });

  const [packing, setPacking] = useState(() => {
    try {
      const saved = localStorage.getItem('tm_packing_list');
      return saved ? JSON.parse(saved) : DEFAULT_PACKING.map((label, i) => ({ id: i + 1, label, done: false }));
    } catch {
      return DEFAULT_PACKING.map((label, i) => ({ id: i + 1, label, done: false }));
    }
  });
  const [newItem, setNewItem] = useState('');

  const loadExpenses = () => {
    if (!activeTripId) return;
    api
      .get(`/trips/${activeTripId}/expenses`)
      .then((res) => setExpenses(res))
      .catch(() => {});
  };

  useEffect(() => {
    loadExpenses();
  }, [activeTripId]);

  useEffect(() => {
    localStorage.setItem('tm_packing_list', JSON.stringify(packing));
  }, [packing]);

  const addExpense = async (e) => {
    e.preventDefault();
    try {
      await api.post('/expenses', {
        trip_id: activeTripId,
        description: form.description,
        category: form.category,
        amount: Number(form.amount),
      });
      setForm({ description: '', category: 'Food', amount: '' });
      showToast('Expense added!');
      loadExpenses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteExpense = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      loadExpenses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addPackingItem = (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    setPacking((prev) => [...prev, { id: Date.now(), label: newItem.trim(), done: false }]);
    setNewItem('');
  };

  const togglePacking = (id) => {
    setPacking((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it)));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-charcoal">Expenses & Packing</h2>
        <p className="text-sm text-charcoal/65">Track your personal food/shopping spend and packing checklist</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Tracker */}
        <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-forest-800 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sunset-500" /> Personal Expense Tracker
            </h3>
            <span className="px-3 py-1 rounded-full bg-forest-700 text-white text-sm font-bold">
              ₹{expenses.total.toFixed(2)}
            </span>
          </div>

          <form onSubmit={addExpense} className="space-y-2.5">
            <input
              required
              placeholder="Item (e.g., Mylari Dosa & coffee)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="px-3 py-2 rounded-xl border border-forest-200 text-sm"
              >
                <option>Food</option>
                <option>Shopping</option>
                <option>Transport</option>
                <option>Tickets</option>
                <option>Other</option>
              </select>
              <input
                required
                type="number"
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="flex-1 px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
          </form>

          <div className="divide-y divide-forest-50 max-h-72 overflow-y-auto">
            {expenses.items.length === 0 ? (
              <p className="text-xs text-charcoal/55 py-4 text-center">No expenses logged yet.</p>
            ) : (
              expenses.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-charcoal">{item.description}</p>
                    <p className="text-[11px] text-charcoal/55">{item.category}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-forest-700">₹{item.amount}</span>
                    <button onClick={() => deleteExpense(item.id)} className="text-red-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Packing Checklist */}
        <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-forest-800 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-sunset-500" /> Packing Checklist
            </h3>
            <span className="text-xs font-bold text-forest-700">
              {packing.filter((i) => i.done).length}/{packing.length} packed
            </span>
          </div>

          <form onSubmit={addPackingItem} className="flex gap-2">
            <input
              placeholder="Add packing item..."
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sunset-500 text-white text-xs font-bold"
            >
              Add
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {packing.map((item) => (
              <div
                key={item.id}
                onClick={() => togglePacking(item.id)}
                className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition ${
                  item.done ? 'bg-forest-50/70 line-through text-charcoal/50' : 'hover:bg-cream'
                }`}
              >
                {item.done ? (
                  <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-forest-300 shrink-0" />
                )}
                <span className="text-sm flex-1">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
