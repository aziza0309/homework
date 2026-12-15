import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Phone, Mail, MapPin, Send, AlertTriangle, HeartPulse,
  CreditCard, CalendarCheck, Plus
} from 'lucide-react';
import { api } from '@/lib/api';
import { calculateAgeLabel, formatCurrency, formatDate, PAYMENT_METHOD_LABELS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { AttendanceRecord, Child, Payment, PaymentMethod } from '@/types';

interface ChildDetailsResponse {
  child: Child;
  payments: Payment[];
  attendance: AttendanceRecord[];
}

const ATT_BADGES: Record<string, { label: string; cls: string }> = {
  present: { label: 'Присутствовал', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  absent: { label: 'Отсутствовал', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  sick: { label: 'Болел', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  vacation: { label: 'Отпуск', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
};

export default function ChildProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [data, setData] = useState<ChildDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({
    amount: 0,
    method: 'card' as PaymentMethod,
    billingMonth: new Date().toISOString().slice(0, 7),
    comment: 'Оплата абонемента',
  });

  const load = useCallback(() => {
    if (!id) return;
    api
      .get<ChildDetailsResponse>(`/api/children/${id}`)
      .then((res) => {
        setData(res);
        setPayForm((prev) => ({
          ...prev,
          amount: res.child.debt > 0 ? res.child.debt : res.child.monthlyFee,
        }));
      })
      .catch(() => {
        showToast('Карточка ребёнка не найдена', 'error');
        navigate('/admin/children');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    try {
      await api.post('/api/payments', {
        childId: data.child.id,
        ...payForm,
      });
      showToast('Оплата успешно проведена!');
      setPayOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка оплаты', 'error');
    }
  };

  const markToday = async (status: 'present' | 'absent' | 'sick' | 'vacation') => {
    if (!data) return;
    const today = new Date().toISOString().slice(0, 10);
    try {
      await api.put('/api/attendance', { childId: data.child.id, date: today, status });
      showToast('Посещаемость на сегодня отмечена');
      load();
    } catch {
      showToast('Ошибка отметки посещаемости', 'error');
    }
  };

  if (loading || !data) {
    return <div className="h-64 rounded-3xl bg-white border border-stone-200 animate-pulse" />;
  }

  const { child, payments, attendance } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/children"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Назад к списку детей
        </Link>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => markToday('present')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-xs font-bold cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4 text-emerald-600" /> Отметить сегодня: Был
          </button>
          <button
            onClick={() => setPayOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Принять оплату
          </button>
        </div>
      </div>

      {/* Header Profile Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-5">
          <div
            className="w-20 h-20 rounded-3xl text-white font-display font-black text-2xl flex items-center justify-center shrink-0 shadow-md"
            style={{ backgroundColor: child.avatarColor }}
          >
            {child.fullName.split(' ').slice(0, 2).map((n) => n[0]).join('')}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                Группа «{child.groupName || 'Не назначена'}»
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                child.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-slate-600'
              }`}>
                {child.status === 'active' ? 'Активен' : child.status === 'paused' ? 'На паузе' : 'Выпускник'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {child.fullName}
            </h2>
            <div className="text-sm text-slate-500 mt-1">
              Дата рождения: <span className="font-semibold text-slate-700">{formatDate(child.birthDate)}</span> ({calculateAgeLabel(child.birthDate)})
              · Зачислен {formatDate(child.enrolledAt)}
            </div>
          </div>
        </div>

        {/* Finance Snapshot */}
        <div className="grid grid-cols-3 gap-4 bg-[#FDFBF7] p-4 rounded-2xl border border-stone-200/80 shrink-0">
          <div>
            <div className="text-[11px] text-slate-400 font-bold uppercase">Начислено</div>
            <div className="font-mono-num font-black text-slate-900 text-base">{formatCurrency(child.tuitionBilled)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-bold uppercase">Оплачено</div>
            <div className="font-mono-num font-black text-emerald-600 text-base">{formatCurrency(child.totalPaid)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-bold uppercase">Долг</div>
            <div className={`font-mono-num font-black text-base ${child.debt > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
              {formatCurrency(child.debt)}
            </div>
          </div>
        </div>
      </div>

      {/* Medical & Allergy Highlight */}
      {child.allergies && child.allergies !== 'Нет' && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold text-sm">Внимание! Выявлена аллергия: {child.allergies}</div>
            {child.medicalNotes && <div className="text-xs text-rose-800 mt-0.5">{child.medicalNotes}</div>}
          </div>
        </div>
      )}

      {/* Details Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Parents & Medical Card */}
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-5">
          <h3 className="font-display font-black text-slate-900 text-lg">Контакты и здоровье</h3>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs text-slate-400 font-bold uppercase">Родитель / представитель</div>
              <div className="font-bold text-slate-900 mt-0.5">{child.parentName}</div>
            </div>
            <div className="flex items-center gap-2 text-slate-700 font-mono-num">
              <Phone className="w-4 h-4 text-amber-600" /> {child.parentPhone}
            </div>
            {child.parentEmail && (
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="w-4 h-4 text-sky-600" /> {child.parentEmail}
              </div>
            )}
            {child.parentTelegram && (
              <div className="flex items-center gap-2 text-slate-700">
                <Send className="w-4 h-4 text-indigo-600" /> {child.parentTelegram}
              </div>
            )}
            {child.address && (
              <div className="flex items-start gap-2 text-slate-700">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> {child.address}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-stone-100 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
              <HeartPulse className="w-4 h-4 text-rose-500" /> Медкарта
            </div>
            <div className="text-sm text-slate-700">
              <span className="font-semibold">Аллергии:</span> {child.allergies || 'Нет'}
            </div>
            <div className="text-sm text-slate-600">
              <span className="font-semibold">Заметки:</span> {child.medicalNotes || 'Без особенностей'}
            </div>
            <div className="text-xs text-slate-400 pt-1">
              Тариф: <span className="font-mono-num font-bold text-slate-700">{formatCurrency(child.monthlyFee)}/мес</span>
            </div>
          </div>
        </div>

        {/* Payments History */}
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-black text-slate-900 text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-600" /> Платежи ({payments.length})
            </h3>
          </div>
          {payments.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Платежей ещё не было</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {payments.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{p.billingMonth}</div>
                    <div className="text-xs text-slate-500">
                      {formatDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method]}
                    </div>
                    {p.comment && <div className="text-[11px] text-slate-400">{p.comment}</div>}
                  </div>
                  <div className="font-mono-num font-bold text-emerald-600 text-sm">
                    +{formatCurrency(p.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attendance History */}
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
          <h3 className="font-display font-black text-slate-900 text-lg mb-4 flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-amber-500" /> Посещаемость ({attendance.length})
          </h3>
          {attendance.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Отметок пока нет</p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {attendance.map((a, idx) => {
                const badge = ATT_BADGES[a.status] || ATT_BADGES.present;
                return (
                  <div key={a.id || idx} className="p-2.5 rounded-xl bg-[#FDFBF7] border border-stone-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono-num font-bold text-slate-800">{formatDate(a.date)}</div>
                      {a.note && <div className="text-[11px] text-slate-500">{a.note}</div>}
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Принять оплату" subtitle={child.fullName}>
        <form onSubmit={handlePayment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Сумма (₽)</label>
            <input
              type="number"
              required
              min={1}
              value={payForm.amount}
              onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Способ</label>
              <select
                value={payForm.method}
                onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="card">Карта</option>
                <option value="transfer">Перевод / СБП</option>
                <option value="cash">Наличные</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Месяц</label>
              <input
                type="month"
                value={payForm.billingMonth}
                onChange={(e) => setPayForm({ ...payForm, billingMonth: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Комментарий</label>
            <input
              value={payForm.comment}
              onChange={(e) => setPayForm({ ...payForm, comment: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer">
            Подтвердить оплату
          </button>
        </form>
      </Modal>
    </div>
  );
}
