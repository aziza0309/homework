import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CreditCard, Send, CalendarPlus, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Child, PaymentMethod } from '@/types';

export default function DebtorsPage() {
  const { showToast } = useToast();
  const [debtors, setDebtors] = useState<Child[]>([]);
  const [allChildren, setAllChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);

  const [payChild, setPayChild] = useState<Child | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('card');

  const [chargeOpen, setChargeOpen] = useState(false);
  const [chargeChildId, setChargeChildId] = useState('');
  const [chargeAmount, setChargeAmount] = useState(5000);

  const load = useCallback(() => {
    Promise.all([api.get<Child[]>('/api/debtors'), api.get<Child[]>('/api/children')])
      .then(([d, all]) => {
        setDebtors(d);
        setAllChildren(all);
      })
      .catch(() => showToast('Ошибка загрузки должников', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const billAllMonth = async () => {
    if (!window.confirm('Начислить ежемесячный абонемент всем активным воспитанникам?')) return;
    try {
      const res = await api.post<{ updated: number }>('/api/debtors/bill-month', {});
      showToast(`Начислено за месяц для ${res.updated} детей`);
      load();
    } catch {
      showToast('Ошибка начисления', 'error');
    }
  };

  const handleIndividualCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/debtors/bill-month', { childId: Number(chargeChildId), amount: Number(chargeAmount) });
      showToast('Дополнительное начисление выставлено');
      setChargeOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка', 'error');
    }
  };

  const handlePayDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payChild) return;
    try {
      await api.post('/api/payments', {
        childId: payChild.id,
        amount: Number(payAmount),
        method: payMethod,
        billingMonth: new Date().toISOString().slice(0, 7),
        comment: 'Погашение задолженности',
      });
      showToast(`Оплата ${formatCurrency(payAmount)} принята!`);
      setPayChild(null);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка оплаты', 'error');
    }
  };

  const sendTelegramReminder = async (child: Child) => {
    try {
      await api.post(`/api/debtors/${child.id}/remind`, {});
      showToast(`Напоминание отправлено родителю (${child.parentName}) в Telegram`);
    } catch {
      showToast('Не удалось отправить напоминание', 'error');
    }
  };

  const totalDebt = debtors.reduce((s, d) => s + d.debt, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Общая дебиторская задолженность</div>
            <div className="font-display text-2xl sm:text-3xl font-black text-rose-600 font-mono-num">
              {formatCurrency(totalDebt)}{' '}
              <span className="text-sm font-bold text-slate-500">({debtors.length} чел.)</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => {
              setChargeChildId(allChildren[0] ? String(allChildren[0].id) : '');
              setChargeOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-slate-800 text-xs font-bold cursor-pointer"
          >
            + Выставить доп. счёт
          </button>
          <button
            onClick={billAllMonth}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" /> Начислить месяц всем
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded-3xl bg-white border border-stone-200 animate-pulse" />
      ) : debtors.length === 0 ? (
        <div className="bg-white rounded-3xl border border-emerald-200 p-12 text-center space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="font-display text-xl font-black text-slate-900">Должников нет!</h3>
          <p className="text-sm text-slate-500">Все родители полностью оплатили текущие начисления.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {debtors.map((d) => (
            <div key={d.id} className="bg-white rounded-3xl border border-rose-200/80 p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-slate-700 text-xs font-bold">
                      {d.groupName || 'Без группы'}
                    </span>
                    <Link
                      to={`/admin/children/${d.id}`}
                      className="font-display font-black text-lg text-slate-900 hover:text-amber-600 block mt-2"
                    >
                      {d.fullName}
                    </Link>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold text-rose-500 uppercase">Долг</div>
                    <div className="font-mono-num font-black text-xl text-rose-600">{formatCurrency(d.debt)}</div>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-2xl bg-[#FDFBF7] border border-stone-100 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Начислено всего:</span>
                    <span className="font-mono-num font-bold text-slate-800">{formatCurrency(d.tuitionBilled)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Оплачено:</span>
                    <span className="font-mono-num font-bold text-emerald-600">{formatCurrency(d.totalPaid)}</span>
                  </div>
                  <div className="pt-1 border-t border-stone-200/70 text-slate-600">
                    Родитель: <span className="font-semibold">{d.parentName}</span> · {d.parentPhone}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setPayChild(d);
                    setPayAmount(d.debt);
                    setPayMethod('card');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" /> Погасить
                </button>
                <button
                  onClick={() => sendTelegramReminder(d)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold cursor-pointer"
                  title="Отправить напоминание в Telegram"
                >
                  <Send className="w-4 h-4" /> Напомнить
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pay Debt Modal */}
      <Modal
        open={Boolean(payChild)}
        onClose={() => setPayChild(null)}
        title="Погашение задолженности"
        subtitle={payChild?.fullName}
      >
        <form onSubmit={handlePayDebt} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Сумма оплаты (₽)</label>
            <input
              type="number"
              required
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Способ оплаты</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="card">Банковская карта</option>
              <option value="transfer">Перевод / СБП</option>
              <option value="cash">Наличные</option>
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer">
            Принять оплату
          </button>
        </form>
      </Modal>

      {/* Additional Charge Modal */}
      <Modal open={chargeOpen} onClose={() => setChargeOpen(false)} title="Дополнительное начисление">
        <form onSubmit={handleIndividualCharge} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Ребёнок</label>
            <select
              value={chargeChildId}
              onChange={(e) => setChargeChildId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              {allChildren.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Сумма начисления (₽)</label>
            <input
              type="number"
              required
              min={1}
              value={chargeAmount}
              onChange={(e) => setChargeAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            Начислить
          </button>
        </form>
      </Modal>
    </div>
  );
}
