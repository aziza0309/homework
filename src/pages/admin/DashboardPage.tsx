import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Baby, CalendarCheck, Wallet, AlertTriangle, TrendingUp, TrendingDown,
  UserPlus, CreditCard, ArrowRight, Utensils, Palette, CheckCircle2, Clock
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate, formatDateTime, MEAL_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/format';
import { useToast } from '@/components/ui/Toast';
import type { DashboardData } from '@/types';

export default function DashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api
      .get<DashboardData>('/api/dashboard')
      .then(setData)
      .catch(() => showToast('Ошибка загрузки дашборда', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateLeadStatus = async (id: number, status: 'new' | 'contacted' | 'enrolled') => {
    try {
      await api.patch(`/api/leads/${id}`, { status });
      showToast('Статус заявки обновлён');
      load();
    } catch {
      showToast('Не удалось обновить статус', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-32 rounded-3xl bg-white border border-stone-200 animate-pulse" />
        ))}
      </div>
    );
  }

  const { kpis } = data;
  const occupancyPct = kpis.totalCapacity > 0 ? Math.round((kpis.activeChildren / kpis.totalCapacity) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-stone-200/80">
        <div>
          <h2 className="font-display font-black text-slate-900 text-base">Операционная сводка сада</h2>
          <p className="text-xs text-slate-500">Все показатели обновляются в реальном времени из базы SQLite</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/children"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors"
          >
            <UserPlus className="w-4 h-4" /> Добавить ребёнка
          </Link>
          <Link
            to="/admin/payments"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
          >
            <CreditCard className="w-4 h-4" /> Принять платёж
          </Link>
          <Link
            to="/admin/attendance"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
          >
            <CalendarCheck className="w-4 h-4" /> Отметить посещаемость
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <Link to="/admin/children" className="bg-white p-5 rounded-3xl border border-stone-200/80 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Воспитанники</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Baby className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-black text-slate-900 font-mono-num">{kpis.activeChildren}</span>
            <span className="text-xs text-slate-500">из {kpis.totalCapacity} мест ({occupancyPct}%)</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">Групп: {kpis.groupsCount} · Сотрудников: {kpis.staffCount}</div>
        </Link>

        <Link to="/admin/attendance" className="bg-white p-5 rounded-3xl border border-stone-200/80 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Посещаемость сегодня</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-black text-emerald-600 font-mono-num">{kpis.presentToday}</span>
            <span className="text-xs text-slate-500">отмечено всего {kpis.attendanceMarkedToday} из {kpis.activeChildren}</span>
          </div>
          <div className="mt-2 text-xs text-emerald-700 font-semibold">Открыть журнал →</div>
        </Link>

        <Link to="/admin/cashbox" className="bg-white p-5 rounded-3xl border border-stone-200/80 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Баланс кассы</span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 font-display text-3xl font-black text-slate-900 font-mono-num">
            {formatCurrency(kpis.cashboxTotal)}
          </div>
          <div className="mt-2 text-xs text-slate-500">Наличные + Карты + Расчётный счёт</div>
        </Link>

        <Link to="/admin/payments" className="bg-white p-5 rounded-3xl border border-stone-200/80 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Выручка за месяц</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 font-display text-3xl font-black text-emerald-700 font-mono-num">
            {formatCurrency(kpis.monthlyRevenue)}
          </div>
          <div className="mt-2 text-xs text-slate-500">Оплаты родителей в текущем месяце</div>
        </Link>

        <Link to="/admin/expenses" className="bg-white p-5 rounded-3xl border border-stone-200/80 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Расходы за месяц</span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 font-display text-3xl font-black text-slate-900 font-mono-num">
            {formatCurrency(kpis.monthlyExpenses)}
          </div>
          <div className="mt-2 text-xs text-slate-500">Продукты, аренда, ФОТ, материалы</div>
        </Link>

        <Link to="/admin/debtors" className="bg-white p-5 rounded-3xl border border-rose-200/80 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-600 uppercase">Дебиторская задолженность</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-black text-rose-600 font-mono-num">
              {formatCurrency(kpis.totalDebt)}
            </span>
          </div>
          <div className="mt-2 text-xs text-rose-700 font-semibold">
            Должников: {kpis.debtorsCount} чел. → Перейти к списку
          </div>
        </Link>
      </div>

      {/* Main 2-column widgets */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Leads from Landing Page */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-stone-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-black text-slate-900 text-lg flex items-center gap-2">
                Заявки с лендинга
                {kpis.newLeadsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                    {kpis.newLeadsCount} новых
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500">Записи на экскурсию с публичного сайта</p>
            </div>
          </div>

          <div className="space-y-3">
            {data.recentLeads.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">Заявок пока нет</p>
            ) : (
              data.recentLeads.map((lead) => (
                <div key={lead.id} className="p-4 rounded-2xl bg-[#FDFBF7] border border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {lead.parentName} <span className="text-slate-400 font-normal">· {lead.phone}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Ребёнок: <span className="font-semibold">{lead.childName}</span> ({lead.childAge})
                      {lead.preferredGroup && ` · Группа «${lead.preferredGroup}»`}
                    </div>
                    {lead.message && <div className="text-xs text-slate-500 italic mt-1">«{lead.message}»</div>}
                    <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDateTime(lead.createdAt)}
                    </div>
                  </div>
                  <select
                    value={lead.status}
                    onChange={(e) => updateLeadStatus(lead.id, e.target.value as 'new' | 'contacted' | 'enrolled')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      lead.status === 'new'
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : lead.status === 'contacted'
                        ? 'bg-sky-50 border-sky-300 text-sky-800'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    }`}
                  >
                    <option value="new">Новая</option>
                    <option value="contacted">Связались</option>
                    <option value="enrolled">Зачислен</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Group Occupancy & Recent Payments */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-black text-slate-900 text-lg">Заполняемость групп</h3>
              <Link to="/admin/groups" className="text-xs font-bold text-amber-600 hover:underline flex items-center gap-1">
                Все группы <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="space-y-3.5">
              {data.groupOccupancy.map((g) => {
                const pct = g.capacity > 0 ? Math.min(100, Math.round((g.enrolled / g.capacity) * 100)) : 0;
                return (
                  <div key={g.id}>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-800">{g.name}</span>
                      <span className="text-slate-500 font-mono-num">{g.enrolled} / {g.capacity} ({pct}%)</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: g.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-black text-slate-900 text-lg">Последние платежи</h3>
              <Link to="/admin/payments" className="text-xs font-bold text-amber-600 hover:underline flex items-center gap-1">
                Все платежи <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-stone-100">
              {data.recentPayments.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/admin/children/${p.childId}`} className="font-bold text-sm text-slate-900 hover:text-amber-600 truncate block">
                      {p.childName}
                    </Link>
                    <div className="text-[11px] text-slate-400">
                      {formatDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method] || p.method}
                    </div>
                  </div>
                  <div className="font-mono-num font-bold text-sm text-emerald-600 shrink-0">
                    +{formatCurrency(p.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Today's Menu & Activities */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-black text-slate-900 text-lg flex items-center gap-2">
              <Utensils className="w-5 h-5 text-amber-500" /> Меню на сегодня
            </h3>
            <Link to="/admin/menu" className="text-xs font-bold text-amber-600 hover:underline">Редактировать →</Link>
          </div>
          <div className="space-y-2.5">
            {data.todayMenu.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#FDFBF7] border border-stone-100">
                <div>
                  <span className="text-[11px] font-bold uppercase text-amber-700">
                    {MEAL_LABELS[m.mealType]?.label || m.mealType}
                  </span>
                  <div className="font-bold text-sm text-slate-900">{m.dishName}</div>
                </div>
                <span className="text-xs font-mono-num text-slate-400 shrink-0">{m.calories} ккал</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-black text-slate-900 text-lg flex items-center gap-2">
              <Palette className="w-5 h-5 text-violet-500" /> Занятия сегодня
            </h3>
            <Link to="/admin/activities" className="text-xs font-bold text-amber-600 hover:underline">Расписание →</Link>
          </div>
          {data.todayActivities.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
              Занятий на этот день не запланировано
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.todayActivities.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FDFBF7] border border-stone-100">
                  <div>
                    <div className="font-bold text-sm text-slate-900">{a.title}</div>
                    <div className="text-xs text-slate-500">
                      Группа «{a.groupName || 'Все'}» · {a.room} · {a.teacherName || 'Педагог'}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-mono-num font-bold text-slate-700 shrink-0">
                    {a.startTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
