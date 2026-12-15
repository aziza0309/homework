import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Phone, Mail, Globe } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Group, StaffMember } from '@/types';

const DEPT_LABELS: Record<string, string> = {
  pedagogy: 'Воспитатели',
  specialists: 'Профильные педагоги',
  administration: 'Администрация',
  kitchen: 'Кухня и хозблок',
};

const EMPTY_STAFF = {
  fullName: '',
  role: '',
  department: 'pedagogy' as StaffMember['department'],
  phone: '',
  email: '',
  experienceYears: 5,
  education: '',
  bio: '',
  salary: 75000,
  groupId: '',
  showOnLanding: true,
  photoUrl: '/illustrations/staff-1.svg',
  status: 'active' as 'active' | 'vacation',
};

export default function StaffPage() {
  const { showToast } = useToast();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [deptFilter, setDeptFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_STAFF);

  const load = useCallback(() => {
    Promise.all([api.get<StaffMember[]>('/api/staff'), api.get<Group[]>('/api/groups')])
      .then(([s, g]) => {
        setStaff(s);
        setGroups(g);
      })
      .catch(() => showToast('Ошибка загрузки сотрудников', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_STAFF);
    setModalOpen(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditingId(s.id);
    setForm({
      fullName: s.fullName,
      role: s.role,
      department: s.department,
      phone: s.phone,
      email: s.email,
      experienceYears: s.experienceYears,
      education: s.education,
      bio: s.bio,
      salary: s.salary,
      groupId: s.groupId ? String(s.groupId) : '',
      showOnLanding: s.showOnLanding,
      photoUrl: s.photoUrl,
      status: s.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/staff/${editingId}`, form);
        showToast('Профиль сотрудника обновлён');
      } else {
        await api.post('/api/staff', form);
        showToast('Сотрудник добавлен в штат');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    }
  };

  const handleDelete = async (s: StaffMember) => {
    if (!window.confirm(`Удалить сотрудника «${s.fullName}»?`)) return;
    try {
      await api.delete(`/api/staff/${s.id}`);
      showToast('Сотрудник удалён');
      load();
    } catch {
      showToast('Ошибка удаления', 'error');
    }
  };

  const filtered = staff.filter((s) => deptFilter === 'all' || s.department === deptFilter);
  const totalPayroll = filtered.reduce((sum, s) => sum + s.salary, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Все отделы ({staff.length})</option>
            {Object.entries(DEPT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <div className="px-3.5 py-2 rounded-xl bg-stone-100 text-slate-800 text-xs font-extrabold font-mono-num">
            ФОТ выборки: {formatCurrency(totalPayroll)}/мес
          </div>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Добавить сотрудника
        </button>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((s) => (
          <div key={s.id} className="bg-white rounded-3xl border border-stone-200/80 p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={s.photoUrl || '/illustrations/staff-1.svg'}
                    alt={s.fullName}
                    className="w-16 h-16 rounded-2xl object-cover border border-stone-200 shrink-0"
                  />
                  <div>
                    <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      {DEPT_LABELS[s.department] || s.department}
                    </span>
                    <h3 className="font-display font-black text-slate-900 text-base mt-1 leading-snug">{s.fullName}</h3>
                    <div className="text-xs font-bold text-emerald-700">{s.role}</div>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => openEdit(s)} className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(s)} className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 mt-3 leading-relaxed">{s.bio || 'Описание не заполнено'}</p>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-mono-num"><Phone className="w-3.5 h-3.5 text-slate-400" /> {s.phone || '—'}</div>
                <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-400" /> {s.email || '—'}</div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-400">Оклад:</span>{' '}
                <span className="font-mono-num font-black text-slate-900">{formatCurrency(s.salary)}</span>
              </div>
              {s.showOnLanding ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg">
                  <Globe className="w-3.5 h-3.5" /> На лендинге
                </span>
              ) : (
                <span className="text-slate-400 font-semibold">Скрыт на сайте</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Редактировать сотрудника' : 'Новый сотрудник'} size="lg">
        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">ФИО *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Должность *</label>
            <input
              required
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Отдел</label>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value as StaffMember['department'] })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              {Object.entries(DEPT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Телефон</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Email</label>
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Стаж (лет)</label>
            <input
              type="number"
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Оклад (₽/мес)</label>
            <input
              type="number"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Закреплённая группа</label>
            <select
              value={form.groupId}
              onChange={(e) => setForm({ ...form, groupId: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="">Без группы</option>
              {groups.map((g) => (
                <option key={g.id} value={String(g.id)}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Образование</label>
            <input
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">О педагоге (для лендинга)</label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              id="showOnLanding"
              type="checkbox"
              checked={form.showOnLanding}
              onChange={(e) => setForm({ ...form, showOnLanding: e.target.checked })}
              className="w-4 h-4 accent-amber-500"
            />
            <label htmlFor="showOnLanding" className="text-sm font-bold text-slate-700 cursor-pointer">
              Показывать карточку педагога на публичном лендинге
            </label>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
              Сохранить сотрудника
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
