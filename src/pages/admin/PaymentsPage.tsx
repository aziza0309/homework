import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Search, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Child, Payment, PaymentMethod } from '@/types';

export default function PaymentsPage() {
  const { showToast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    childId: '',
    amount: 35000,
    method: 'card' as PaymentMethod,
    category: 'tuition' as 'tuition' | 'extra' | 'deposit',
    billingMonth: new Date().toISOString().slice(0, 7),
    paidAt: new Date().toISOString().slice(0, 10),
    comment: 'Абонемент за месяц',
  });

  const load = useCallback(() => {
    Promise.all([api.get<Payment[]>('/api/payments'), api.get<Child[]>('/api/children')])
      .then(([p, c]) => {
        setPayments(p);
        setChildren(c);
      })
      .catch(() => showToast('Ошибка загрузки платежей', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    const first = children[0];
    setForm({
      childId: first ? String(first.id) : '',
      amount: first ? (first.debt > 0 ? first.debt : first.monthlyFee) : 35000,
      method: 'card',
      category: 'tuition',
      billingMonth: new Date().toISOString().slice(0, 7),
      paidAt: new Date().toISOString().slice(0, 10),
      comment: 'Оплата абонемента',
    });
    setModalOpen(true);
  };

  const handleChildChange = (cid: string) => {
    const found = children.find((c) => String(c.id) === cid);
    setForm((prev) => ({
      ...prev,
      childId: cid,
      amount: found ? (found.debt > 0 ? found.debt : found.monthlyFee) : prev.amount,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/payments', { ...form, childId: Number(form.childId), amount: Number(form.amount) });
      showToast('Платёж зафиксирован и отражён в кассе');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка фиксации платежа', 'error');
    }
  };

  const handleDelete = async (p: Payment) => {
    if (!window.confirm(`Отменить платёж на ${formatCurrency(p.amount)} (${p.childName})? Сумма также будет убрана из кассы.`)) return;
    try {
      await api.delete(`/api/payments/${p.id}`);
      showToast('Платёж удалён');
      load();
    } catch {
      showToast('Не удалось удалить платёж', 'error');
    }
  };

  const filtered = payments.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || (p.childName || '').toLowerCase().includes(q) || p.comment.toLowerCase().includes(q);
    const matchM = methodFilter === 'all' || p.method === methodFilter;
    return matchQ && matchM;
  });

  const totalFiltered = filtered.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по ребёнку или комментарию..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm"
            />
          </div>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Все способы</option>
            <option value="card">Карта</option>
            <option value="transfer">Перевод / СБП</option>
            <option value="cash">Наличные</option>
          </select>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-extrabold font-mono-num">
            Итого: {formatCurrency(totalFiltered)}
          </div>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Зафиксировать платёж
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-extrabold uppercase text-slate-500">
                <th className="py-3.5 px-5">Дата</th>
                <th className="py-3.5 px-4">Ребёнок / Группа</th>
                <th className="py-3.5 px-4">Месяц</th>
                <th className="py-3.5 px-4">Способ</th>
                <th className="py-3.5 px-4">Комментарий</th>
                <th className="py-3.5 px-4 text-right">Сумма</th>
                <th className="py-3.5 px-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50/60">
                  <td className="py-3.5 px-5 font-mono-num text-xs text-slate-600">{formatDate(p.paidAt)}</td>
                  <td className="py-3.5 px-4">
                    <Link to={`/admin/children/${p.childId}`} className="font-bold text-slate-900 hover:text-amber-600">
                      {p.childName}
                    </Link>
                    <div className="text-xs text-slate-400">{p.groupName || 'Без группы'}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600">{p.billingMonth}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-slate-700 text-xs font-bold">
                      {PAYMENT_METHOD_LABELS[p.method] || p.method}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 max-w-xs truncate">{p.comment || '—'}</td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-black text-emerald-600">
                    +{formatCurrency(p.amount)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => handleDelete(p)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                      title="Отменить платёж"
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Новый платёж от родителя">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Воспитанник *</label>
            <select
              required
              value={form.childId}
              onChange={(e) => handleChildChange(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              {children.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.fullName} {c.debt > 0 ? `(долг ${formatCurrency(c.debt)})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Способ оплаты</label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="card">Банковская карта</option>
                <option value="transfer">Перевод / СБП</option>
                <option value="cash">Наличные</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">За какой месяц</label>
              <input
                type="month"
                value={form.billingMonth}
                onChange={(e) => setForm({ ...form, billingMonth: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Дата платежа</label>
              <input
                type="date"
                value={form.paidAt}
                onChange={(e) => setForm({ ...form, paidAt: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Комментарий</label>
            <input
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button type="submit" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer">
            <CreditCard className="w-4 h-4" /> Сохранить платёж
          </button>
        </form>
      </Modal>
    </div>
  );
}
