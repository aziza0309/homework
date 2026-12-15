import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { EXPENSE_CATEGORY_LABELS, formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Expense, PaymentMethod } from '@/types';

export default function ExpensesPage() {
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'food' as Expense['category'],
    amount: 15000,
    method: 'transfer' as PaymentMethod,
    spentAt: new Date().toISOString().slice(0, 10),
    responsible: 'Администратор',
    comment: '',
  });

  const load = useCallback(() => {
    api
      .get<Expense[]>('/api/expenses')
      .then(setExpenses)
      .catch(() => showToast('Ошибка загрузки расходов', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/expenses', { ...form, amount: Number(form.amount) });
      showToast('Расход зафиксирован и списан с кассы');
      setModalOpen(false);
      setForm({ ...form, title: '', comment: '' });
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка добавления расхода', 'error');
    }
  };

  const handleDelete = async (ex: Expense) => {
    if (!window.confirm(`Удалить расход «${ex.title}»?`)) return;
    try {
      await api.delete(`/api/expenses/${ex.id}`);
      showToast('Расход удалён');
      load();
    } catch {
      showToast('Не удалось удалить расход', 'error');
    }
  };

  const filtered = expenses.filter((e) => categoryFilter === 'all' || e.category === categoryFilter);
  const total = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Все категории</option>
            {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <div className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-800 text-xs font-extrabold font-mono-num">
            Итого расходов: {formatCurrency(total)}
          </div>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Добавить расход
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-extrabold uppercase text-slate-500">
                <th className="py-3.5 px-5">Дата</th>
                <th className="py-3.5 px-4">Статья расхода</th>
                <th className="py-3.5 px-4">Категория</th>
                <th className="py-3.5 px-4">Ответственный</th>
                <th className="py-3.5 px-4">Счёт</th>
                <th className="py-3.5 px-4 text-right">Сумма</th>
                <th className="py-3.5 px-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filtered.map((ex) => (
                <tr key={ex.id} className="hover:bg-stone-50/60">
                  <td className="py-3.5 px-5 font-mono-num text-xs text-slate-500">{formatDate(ex.spentAt)}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{ex.title}</div>
                    {ex.comment && <div className="text-xs text-slate-400">{ex.comment}</div>}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-slate-700 text-xs font-bold">
                      {EXPENSE_CATEGORY_LABELS[ex.category] || ex.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{ex.responsible || '—'}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{PAYMENT_METHOD_LABELS[ex.method]}</td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-black text-rose-600">
                    -{formatCurrency(ex.amount)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => handleDelete(ex)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Регистрация расхода">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Название расхода *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Закупка овощей и фруктов"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Категория</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Expense['category'] })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Сумма (₽) *</label>
              <input
                type="number"
                required
                min={1}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Списать со счёта</label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="transfer">Расчётный счёт</option>
                <option value="card">Карта</option>
                <option value="cash">Наличные (касса)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Дата</label>
              <input
                type="date"
                value={form.spentAt}
                onChange={(e) => setForm({ ...form, spentAt: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Ответственный</label>
            <input
              value={form.responsible}
              onChange={(e) => setForm({ ...form, responsible: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Комментарий</label>
            <input
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            Сохранить расход
          </button>
        </form>
      </Modal>
    </div>
  );
}
