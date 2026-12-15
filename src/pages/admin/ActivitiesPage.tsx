import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Clock, MapPin, User } from 'lucide-react';
import { api } from '@/lib/api';
import { ACTIVITY_CATEGORY_LABELS, WEEKDAYS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Activity, Group, StaffMember } from '@/types';

const EMPTY_ACT = {
  title: '',
  category: 'creative' as Activity['category'],
  groupId: '',
  teacherId: '',
  dayOfWeek: 1,
  startTime: '10:00',
  endTime: '10:45',
  room: 'Каб. 101',
};

export default function ActivitiesPage() {
  const { showToast } = useToast();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [groupFilter, setGroupFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_ACT);

  const load = useCallback(() => {
    Promise.all([
      api.get<Activity[]>('/api/activities'),
      api.get<Group[]>('/api/groups'),
      api.get<StaffMember[]>('/api/staff'),
    ])
      .then(([a, g, s]) => {
        setActivities(a);
        setGroups(g);
        setStaff(s);
      })
      .catch(() => showToast('Ошибка загрузки расписания', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = (day = 1) => {
    setEditingId(null);
    setForm({
      ...EMPTY_ACT,
      dayOfWeek: day,
      groupId: groups[0] ? String(groups[0].id) : '',
      teacherId: staff[0] ? String(staff[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (a: Activity) => {
    setEditingId(a.id);
    setForm({
      title: a.title,
      category: a.category,
      groupId: a.groupId ? String(a.groupId) : '',
      teacherId: a.teacherId ? String(a.teacherId) : '',
      dayOfWeek: a.dayOfWeek,
      startTime: a.startTime,
      endTime: a.endTime,
      room: a.room,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/activities/${editingId}`, form);
        showToast('Занятие обновлено');
      } else {
        await api.post('/api/activities', form);
        showToast('Занятие добавлено в расписание');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    }
  };

  const handleDelete = async (a: Activity) => {
    if (!window.confirm(`Удалить занятие «${a.title}»?`)) return;
    try {
      await api.delete(`/api/activities/${a.id}`);
      showToast('Занятие удалено');
      load();
    } catch {
      showToast('Ошибка удаления', 'error');
    }
  };

  const filtered = activities.filter((a) => groupFilter === 'all' || String(a.groupId) === groupFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Все группы</option>
            {groups.map((g) => (
              <option key={g.id} value={String(g.id)}>Группа «{g.name}»</option>
            ))}
          </select>
        </div>

        <button
          onClick={() => openCreate(1)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Добавить занятие
        </button>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((day) => {
          const dayActs = filtered.filter((a) => a.dayOfWeek === day);
          return (
            <div key={day} className="bg-white rounded-3xl border border-stone-200/80 p-4 flex flex-col space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <h3 className="font-display font-black text-slate-900">{WEEKDAYS[day]}</h3>
                <button
                  onClick={() => openCreate(day)}
                  className="p-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {dayActs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Нет занятий</div>
              ) : (
                <div className="space-y-2.5">
                  {dayActs.map((a) => {
                    const cat = ACTIVITY_CATEGORY_LABELS[a.category] || ACTIVITY_CATEGORY_LABELS.creative;
                    return (
                      <div key={a.id} className="p-3 rounded-2xl bg-[#FDFBF7] border border-stone-200/70 space-y-2">
                        <div className="flex items-start justify-between gap-1">
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${cat.badge}`}>
                            {cat.label}
                          </span>
                          <div className="flex gap-1">
                            <button onClick={() => openEdit(a)} className="p-1 text-amber-700 hover:bg-amber-100 rounded cursor-pointer">
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button onClick={() => handleDelete(a)} className="p-1 text-rose-700 hover:bg-rose-100 rounded cursor-pointer">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="font-bold text-xs text-slate-900 leading-snug">{a.title}</div>

                        <div className="space-y-1 text-[11px] text-slate-500">
                          <div className="flex items-center gap-1.5 font-mono-num text-slate-700 font-semibold">
                            <Clock className="w-3 h-3 text-amber-600" /> {a.startTime}–{a.endTime}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3 h-3" /> {a.groupName || 'Все'} · {a.room}
                          </div>
                          {a.teacherName && (
                            <div className="flex items-center gap-1.5 truncate">
                              <User className="w-3 h-3" /> {a.teacherName}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Редактировать занятие' : 'Новое занятие'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Название занятия *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              placeholder="Английский в игре"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Направление</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Activity['category'] })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                {Object.entries(ACTIVITY_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">День недели</label>
              <select
                value={form.dayOfWeek}
                onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                {[1, 2, 3, 4, 5].map((d) => (
                  <option key={d} value={d}>{WEEKDAYS[d]}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Начало</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Окончание</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Группа</label>
              <select
                value={form.groupId}
                onChange={(e) => setForm({ ...form, groupId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="">Все группы</option>
                {groups.map((g) => (
                  <option key={g.id} value={String(g.id)}>{g.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Педагог</label>
              <select
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="">Не назначен</option>
                {staff.map((s) => (
                  <option key={s.id} value={String(s.id)}>{s.fullName}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Кабинет / Зал</label>
            <input
              value={form.room}
              onChange={(e) => setForm({ ...form, room: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            Сохранить занятие
          </button>
        </form>
      </Modal>
    </div>
  );
}
