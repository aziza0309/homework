import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { useToast } from '@/components/ui/Toast';
import type { AnalyticsData } from '@/types';

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    api
      .get<AnalyticsData>('/api/analytics')
      .then(setData)
      .catch(() => showToast('Ошибка загрузки аналитики', 'error'));
  }, [showToast]);

  if (!data) {
    return <div className="h-64 rounded-3xl bg-white border border-stone-200 animate-pulse" />;
  }

  const maxFinance = Math.max(
    100000,
    ...data.monthlyFinance.flatMap((m) => [m.revenue, m.expenses])
  );
  const totalExpenses = Math.max(1, data.expenseByCategory.reduce((s, e) => s + e.amount, 0));
  const totalPayments = Math.max(1, data.paymentByMethod.reduce((s, p) => s + p.amount, 0));

  const expColors = ['#F59E0B', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#14B8A6', '#64748B'];

  return (
    <div className="space-y-6">
      {/* Monthly Revenue vs Expenses Chart */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-xl font-black text-slate-900">Выручка и расходы по месяцам</h2>
            <p className="text-xs text-slate-500">Динамика поступлений и затрат детского сада за последние 4 месяца</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-500" /> Выручка</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-rose-400" /> Расходы</span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 sm:gap-8 items-end h-60 pt-6 border-b border-stone-200">
          {data.monthlyFinance.map((m) => {
            const revH = Math.round((m.revenue / maxFinance) * 180);
            const expH = Math.round((m.expenses / maxFinance) * 180);
            return (
              <div key={m.month} className="flex flex-col items-center justify-end h-full">
                <div className="flex items-end gap-2 sm:gap-3 h-[185px]">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-mono-num font-bold text-emerald-700 hidden sm:block">
                      {m.revenue > 0 ? `${Math.round(m.revenue / 1000)}k` : '0'}
                    </span>
                    <div
                      className="w-7 sm:w-11 rounded-t-xl bg-emerald-500 transition-all"
                      style={{ height: `${Math.max(4, revH)}px` }}
                      title={`Выручка: ${formatCurrency(m.revenue)}`}
                    />
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-mono-num font-bold text-rose-600 hidden sm:block">
                      {m.expenses > 0 ? `${Math.round(m.expenses / 1000)}k` : '0'}
                    </span>
                    <div
                      className="w-7 sm:w-11 rounded-t-xl bg-rose-400 transition-all"
                      style={{ height: `${Math.max(4, expH)}px` }}
                      title={`Расходы: ${formatCurrency(m.expenses)}`}
                    />
                  </div>
                </div>
                <div className="mt-3 text-xs font-extrabold text-slate-700">{m.label}</div>
                <div className={`text-[11px] font-mono-num font-bold ${m.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {m.profit >= 0 ? '+' : ''}{formatCurrency(m.profit)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Expenses by Category */}
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
          <h3 className="font-display text-lg font-black text-slate-900">Структура расходов</h3>
          <div className="space-y-3.5">
            {data.expenseByCategory.map((e, idx) => {
              const pct = Math.round((e.amount / totalExpenses) * 100);
              return (
                <div key={e.category}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-700">{e.label}</span>
                    <span className="font-mono-num text-slate-900">
                      {formatCurrency(e.amount)} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: expColors[idx % expColors.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payments by Method */}
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
          <h3 className="font-display text-lg font-black text-slate-900">Способы оплаты родителей</h3>
          <div className="space-y-4">
            {data.paymentByMethod.map((p, idx) => {
              const pct = Math.round((p.amount / totalPayments) * 100);
              const barColor = idx === 0 ? '#3B82F6' : idx === 1 ? '#10B981' : '#F59E0B';
              return (
                <div key={p.method} className="p-4 rounded-2xl bg-[#FDFBF7] border border-stone-100">
                  <div className="flex justify-between items-center text-sm font-bold mb-2">
                    <span className="text-slate-800">{p.label}</span>
                    <span className="font-mono-num text-slate-900">{formatCurrency(p.amount)} ({pct}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-200/70 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Attendance Trend */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
        <h3 className="font-display text-lg font-black text-slate-900 mb-4">Посещаемость за последние дни</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {data.attendanceTrend.map((day) => {
            const total = day.present + day.absent + day.sick;
            const rate = total > 0 ? Math.round((day.present / total) * 100) : 0;
            return (
              <div key={day.date} className="p-4 rounded-2xl bg-[#FDFBF7] border border-stone-200/70 text-center">
                <div className="text-xs font-mono-num font-bold text-slate-500">{formatDate(day.date)}</div>
                <div className="font-display text-2xl font-black text-emerald-600 mt-1 font-mono-num">{rate}%</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Были: <span className="font-bold text-slate-800">{day.present}</span> · Болели: {day.sick}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
