import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Users, DoorOpen, UserCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Child, Group, StaffMember } from '@/types';
import { Link } from 'react-router-dom';

const EMPTY_GROUP = {
  name: '',
  ageRange: '',
  capacity: 15,
  monthlyFee: 36000,
  room: '',
  teacherId: '',
  color: '#F59E0B',
  description: '',
};

export default function GroupsPage() {
  const { showToast } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_GROUP);
  const [viewGroup, setViewGroup] = useState<Group | null>(null);

  const load = useCallback(() => {
    Promise.all([
      api.get<Group[]>('/api/groups'),
      api.get<StaffMember[]>('/api/staff'),
      api.get<Child[]>('/api/children'),
    ])
      .then(([g, s, c]) => {
        setGroups(g);
        setStaff(s);
        setChildren(c);
      })
      .catch(() => showToast('Ошибка загрузки групп', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_GROUP);
    setModalOpen(true);
  };

  const openEdit = (g: Group) => {
    setEditingId(g.id);
    setForm({
      name: g.name,
      ageRange: g.ageRange,
      capacity: g.capacity,
      monthlyFee: g.monthlyFee,
      room: g.room,
      teacherId: g.teacherId ? String(g.teacherId) : '',
      color: g.color,
      description: g.description,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/groups/${editingId}`, form);
        showToast('Группа обновлена');
      } else {
        await api.post('/api/groups', form);
        showToast('Новая группа создана');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    }
  };

  const handleDelete = async (g: Group) => {
    if (!window.confirm(`Удалить группу «${g.name}»? Дети останутся в базе без группы.`)) return;
    try {
      await api.delete(`/api/groups/${g.id}`);
      showToast('Группа удалена');
      load();
    } catch {
      showToast('Не удалось удалить группу', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-stone-200/80">
        <div>
          <h2 className="font-display font-black text-slate-900 text-base">Учебные группы ({groups.length})</h2>
          <p className="text-xs text-slate-500">Изменения автоматически отображаются на публичном лендинге</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Создать группу
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {groups.map((g) => {
          const enrolled = g.childrenCount || 0;
          const pct = g.capacity > 0 ? Math.min(100, Math.round((enrolled / g.capacity) * 100)) : 0;
          return (
            <div key={g.id} className="bg-white rounded-3xl border border-stone-200/80 p-6 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-white"
                      style={{ backgroundColor: g.color }}
                    >
                      {g.ageRange}
                    </span>
                    <h3 className="font-display text-2xl font-black text-slate-900 mt-2">Группа «{g.name}»</h3>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => openEdit(g)} className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(g)} className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-3">{g.description || 'Описание не заполнено'}</p>

                <div className="grid grid-cols-2 gap-3 mt-4 text-xs text-slate-600">
                  <div className="flex items-center gap-2 bg-[#FDFBF7] p-2.5 rounded-xl border border-stone-100">
                    <DoorOpen className="w-4 h-4 text-amber-600" />
                    <span>{g.room || 'Кабинет не указан'}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#FDFBF7] p-2.5 rounded-xl border border-stone-100">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span className="truncate">{g.teacherName || 'Без воспитателя'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-stone-100">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-500">Заполненность</span>
                    <span className="font-mono-num text-slate-800">{enrolled} / {g.capacity} детей</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: g.color }} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="font-mono-num font-black text-lg text-slate-900">
                    {formatCurrency(g.monthlyFee)} <span className="text-xs font-normal text-slate-400">/ мес</span>
                  </div>
                  <button
                    onClick={() => setViewGroup(g)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    <Users className="w-4 h-4" /> Список детей ({enrolled})
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Group Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Редактировать группу' : 'Создать новую группу'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Название группы *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Солнышки"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Возраст *</label>
              <input
                required
                value={form.ageRange}
                onChange={(e) => setForm({ ...form, ageRange: e.target.value })}
                placeholder="3–4 года"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Мест (лимит)</label>
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Стоимость (₽)</label>
              <input
                type="number"
                value={form.monthlyFee}
                onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Цвет бейджа</label>
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-full h-[38px] p-1 rounded-xl border border-stone-300 cursor-pointer"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Кабинет</label>
              <input
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder="Каб. 103"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Воспитатель</label>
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
            <label className="block text-xs font-bold text-slate-600 mb-1">Описание программы</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            {editingId ? 'Сохранить' : 'Создать группу'}
          </button>
        </form>
      </Modal>

      {/* Group Children Modal */}
      <Modal
        open={Boolean(viewGroup)}
        onClose={() => setViewGroup(null)}
        title={viewGroup ? `Воспитанники группы «${viewGroup.name}»` : ''}
      >
        <div className="space-y-2">
          {children.filter((c) => c.groupId === viewGroup?.id).length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">В этой группе пока нет детей</p>
          ) : (
            children
              .filter((c) => c.groupId === viewGroup?.id)
              .map((c) => (
                <Link
                  key={c.id}
                  to={`/admin/children/${c.id}`}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#FDFBF7] hover:bg-amber-50 border border-stone-200/70 transition-colors"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">{c.fullName}</div>
                    <div className="text-xs text-slate-500">Родитель: {c.parentName} ({c.parentPhone})</div>
                  </div>
                  <span className="text-xs font-bold text-amber-700">Открыть →</span>
                </Link>
              ))
          )}
        </div>
      </Modal>
    </div>
  );
}
