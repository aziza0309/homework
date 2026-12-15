import React, { useCallback, useEffect, useState } from 'react';
import { Check, X as XIcon, Thermometer, Plane, CheckCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { AttendanceRecord, AttendanceStatus, Group } from '@/types';
import { Link } from 'react-router-dom';

interface AttendanceRow extends AttendanceRecord {
  avatarColor?: string;
  allergies?: string;
  isMarked?: boolean;
}

const STATUS_BUTTONS: Array<{
  value: AttendanceStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeCls: string;
}> = [
  { value: 'present', label: 'Был', icon: Check, activeCls: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'absent', label: 'Не был', icon: XIcon, activeCls: 'bg-slate-700 text-white border-slate-700' },
  { value: 'sick', label: 'Болеет', icon: Thermometer, activeCls: 'bg-rose-600 text-white border-rose-600' },
  { value: 'vacation', label: 'Отпуск', icon: Plane, activeCls: 'bg-sky-600 text-white border-sky-600' },
];

export default function AttendancePage() {
  const { showToast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [groupId, setGroupId] = useState('all');
  const [groups, setGroups] = useState<Group[]>([]);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ date });
    if (groupId !== 'all') params.set('groupId', groupId);
    Promise.all([
      api.get<AttendanceRow[]>(`/api/attendance?${params.toString()}`),
      api.get<Group[]>('/api/groups'),
    ])
      .then(([att, grps]) => {
        setRows(att);
        setGroups(grps);
      })
      .catch(() => showToast('Ошибка загрузки журнала посещаемости', 'error'))
      .finally(() => setLoading(false));
  }, [date, groupId, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (childId: number, status: AttendanceStatus, note = '') => {
    // Optimistic update
    setRows((prev) => prev.map((r) => (r.childId === childId ? { ...r, status, note, isMarked: true } : r)));
    try {
      await api.put('/api/attendance', { childId, date, status, note });
    } catch {
      showToast('Не удалось сохранить отметку', 'error');
      load();
    }
  };

  const markAllPresent = async () => {
    const records = rows.map((r) => ({ childId: r.childId, status: 'present', note: r.note || '' }));
    try {
      await api.post('/api/attendance/bulk', { date, records });
      showToast(`Отмечено присутствие для ${records.length} детей`);
      load();
    } catch {
      showToast('Ошибка массовой отметки', 'error');
    }
  };

  const counts = rows.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    },
    { present: 0, absent: 0, sick: 0, vacation: 0 } as Record<AttendanceStatus, number>
  );

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Дата</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-mono-num font-bold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Группа</label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
            >
              <option value="all">Все группы</option>
              {groups.map((g) => (
                <option key={g.id} value={String(g.id)}>{g.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">Были: {counts.present}</span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700">Болеют: {counts.sick}</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">Нет: {counts.absent + counts.vacation}</span>
          </div>
          <button
            onClick={markAllPresent}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" /> Отметить всех «Был»
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 divide-y divide-stone-100">
        {loading ? (
          <div className="p-8 text-center text-slate-400 text-sm">Загрузка журнала...</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">Нет активных детей в выбранной группе</div>
        ) : (
          rows.map((r) => (
            <div key={r.childId} className="p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-stone-50/50">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-2xl text-white font-black text-xs flex items-center justify-center shrink-0"
                  style={{ backgroundColor: r.avatarColor || '#F59E0B' }}
                >
                  {(r.childName || '').split(' ').slice(0, 2).map((n) => n[0]).join('')}
                </div>
                <div className="min-w-0">
                  <Link to={`/admin/children/${r.childId}`} className="font-bold text-slate-900 hover:text-amber-600 text-sm block truncate">
                    {r.childName}
                  </Link>
                  <div className="text-xs text-slate-500">
                    Группа «{r.groupName || 'Без группы'}»
                    {!r.isMarked && <span className="ml-2 text-amber-600 font-semibold">(не отмечен, по умолч. Был)</span>}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {STATUS_BUTTONS.map((btn) => {
                  const active = r.status === btn.value;
                  return (
                    <button
                      key={btn.value}
                      onClick={() => setStatus(r.childId, btn.value, r.note)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        active ? btn.activeCls : 'bg-white border-stone-200 text-slate-600 hover:bg-stone-100'
                      }`}
                    >
                      <btn.icon className="w-3.5 h-3.5" />
                      {btn.label}
                    </button>
                  );
                })}
                <input
                  value={r.note || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRows((prev) => prev.map((x) => (x.childId === r.childId ? { ...x, note: val } : x)));
                  }}
                  onBlur={(e) => setStatus(r.childId, r.status, e.target.value)}
                  placeholder="Примечание..."
                  className="px-3 py-1.5 rounded-xl border border-stone-200 bg-[#FDFBF7] text-xs w-44 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
