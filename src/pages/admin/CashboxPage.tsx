import React, { useCallback, useEffect, useState } from 'react';
import { Wallet, Banknote, CreditCard, Landmark, ArrowUpRight, ArrowDownRight, ArrowLeftRight, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency, formatDateTime, PAYMENT_METHOD_LABELS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { CashboxSummary, PaymentMethod } from '@/types';

export default function CashboxPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<CashboxSummary | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'income' as 'income' | 'expense' | 'transfer',
    account: 'cash' as PaymentMethod,
    targetAccount: 'transfer' as PaymentMethod,
    amount: 10000,
    description: '',
  });

  const load = useCallback(() => {
    api
      .get<CashboxSummary>('/api/cashbox')
      .then(setData)
      .catch(() => showToast('Ошибка загрузки кассы', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/cashbox', { ...form, amount: Number(form.amount) });
      showToast('Операция по кассе проведена');
      setModalOpen(false);
      setForm({ type: 'income', account: 'cash', targetAccount: 'transfer', amount: 10000, description: '' });
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка операции', 'error');
    }
  };

  if (!data) {
    return <div className="h-48 rounded-3xl bg-white border border-stone-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Account Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Общий баланс</span>
            <Wallet className="w-5 h-5 text-amber-400" />
          </div>
          <div className="font-display text-3xl font-black mt-3 font-mono-num">{formatCurrency(data.totalBalance)}</div>
          <div className="mt-3 flex gap-3 text-[11px] font-mono-num">
            <span className="text-emerald-400">+{formatCurrency(data.todayIncome)} сегодня</span>
            <span className="text-rose-400">-{formatCurrency(data.todayExpense)}</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-stone-200/80">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Наличные в кассе</span>
            <Banknote className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-black text-slate-900 mt-3 font-mono-num">
            {formatCurrency(data.balances.cash)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Сейф администратора</div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-stone-200/80">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Эквайринг (Карты)</span>
            <CreditCard className="w-5 h-5 text-sky-600" />
          </div>
          <div className="font-display text-2xl font-black text-slate-900 mt-3 font-mono-num">
            {formatCurrency(data.balances.card)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Терминал оплаты</div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-stone-200/80">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Расчётный счёт</span>
            <Landmark className="w-5 h-5 text-violet-600" />
          </div>
          <div className="font-display text-2xl font-black text-slate-900 mt-3 font-mono-num">
            {formatCurrency(data.balances.transfer)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Безналичные / СБП</div>
        </div>
      </div>

      {/* Action Header */}
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-black text-slate-900 text-base">Кассовая книга (журнал проводок)</h3>
          <p className="text-xs text-slate-500">Все оплаты от родителей и расходы автоматически отражаются здесь</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Кассовая операция / Инкассация
        </button>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-extrabold uppercase text-slate-500">
                <th className="py-3.5 px-5">Дата и время</th>
                <th className="py-3.5 px-4">Тип</th>
                <th className="py-3.5 px-4">Счёт</th>
                <th className="py-3.5 px-4">Описание</th>
                <th className="py-3.5 px-5 text-right">Сумма</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {data.transactions.map((t) => (
                <tr key={t.id} className="hover:bg-stone-50/60">
                  <td className="py-3.5 px-5 font-mono-num text-xs text-slate-500">{formatDateTime(t.createdAt)}</td>
                  <td className="py-3.5 px-4">
                    {t.type === 'income' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                        <ArrowDownRight className="w-3.5 h-3.5" /> Приход
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold">
                        <ArrowUpRight className="w-3.5 h-3.5" /> Расход
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-bold text-slate-700">
                    {PAYMENT_METHOD_LABELS[t.account] || t.account}
                  </td>
                  <td className="py-3.5 px-4 text-slate-800">{t.description}</td>
                  <td className={`py-3.5 px-5 text-right font-mono-num font-black ${
                    t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Operation Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Новая кассовая операция">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'income', label: 'Приход', icon: ArrowDownRight },
              { id: 'expense', label: 'Выдача', icon: ArrowUpRight },
              { id: 'transfer', label: 'Перевод', icon: ArrowLeftRight },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setForm({ ...form, type: item.id as 'income' | 'expense' | 'transfer' })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  form.type === item.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white border-stone-200 text-slate-700'
                }`}
              >
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {form.type === 'transfer' ? 'Откуда' : 'Счёт'}
              </label>
              <select
                value={form.account}
                onChange={(e) => setForm({ ...form, account: e.target.value as PaymentMethod })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="cash">Наличные</option>
                <option value="card">Карты (терминал)</option>
                <option value="transfer">Расчётный счёт</option>
              </select>
            </div>
            {form.type === 'transfer' ? (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Куда</label>
                <select
                  value={form.targetAccount}
                  onChange={(e) => setForm({ ...form, targetAccount: e.target.value as PaymentMethod })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                >
                  <option value="transfer">Расчётный счёт</option>
                  <option value="cash">Наличные</option>
                  <option value="card">Карты</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Сумма (₽)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
                />
              </div>
            )}
          </div>

          {form.type === 'transfer' && (
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Сумма перевода (₽)</label>
              <input
                type="number"
                required
                min={1}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Назначение / комментарий *</label>
            <input
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Например, Инкассация наличных в банк"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            Провести по кассе
          </button>
        </form>
      </Modal>
    </div>
  );
}
