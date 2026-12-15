import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Eye, Edit3, Trash2, CreditCard, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { calculateAgeLabel, formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { Child, Group, PaymentMethod } from '@/types';

const EMPTY_FORM = {
  fullName: '',
  birthDate: '2022-05-15',
  gender: 'boy' as 'boy' | 'girl',
  groupId: '',
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  parentTelegram: '',
  address: '',
  allergies: 'Нет',
  medicalNotes: '',
  monthlyFee: 35000,
  tuitionBilled: 35000,
  status: 'active' as 'active' | 'paused' | 'graduated',
};

export default function ChildrenPage() {
  const { showToast } = useToast();
  const [children, setChildren] = useState<Child[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [payChild, setPayChild] = useState<Child | null>(null);
  const [payForm, setPayForm] = useState({ amount: 35000, method: 'card' as PaymentMethod, billingMonth: new Date().toISOString().slice(0, 7), comment: '' });

  const loadData = useCallback(() => {
    Promise.all([api.get<Child[]>('/api/children'), api.get<Group[]>('/api/groups')])
      .then(([c, g]) => {
        setChildren(c);
        setGroups(g);
      })
      .catch(() => showToast('Ошибка загрузки списка детей', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    const defaultGroup = groups[0];
    setForm({
      ...EMPTY_FORM,
      groupId: defaultGroup ? String(defaultGroup.id) : '',
      monthlyFee: defaultGroup ? defaultGroup.monthlyFee : 35000,
      tuitionBilled: defaultGroup ? defaultGroup.monthlyFee : 35000,
    });
    setModalOpen(true);
  };

  const openEdit = (c: Child) => {
    setEditingId(c.id);
    setForm({
      fullName: c.fullName,
      birthDate: c.birthDate,
      gender: c.gender,
      groupId: c.groupId ? String(c.groupId) : '',
      parentName: c.parentName,
      parentPhone: c.parentPhone,
      parentEmail: c.parentEmail,
      parentTelegram: c.parentTelegram,
      address: c.address,
      allergies: c.allergies,
      medicalNotes: c.medicalNotes,
      monthlyFee: c.monthlyFee,
      tuitionBilled: c.tuitionBilled,
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleGroupSelectChange = (gid: string) => {
    const grp = groups.find((g) => String(g.id) === gid);
    setForm((prev) => ({
      ...prev,
      groupId: gid,
      monthlyFee: grp ? grp.monthlyFee : prev.monthlyFee,
      tuitionBilled: editingId ? prev.tuitionBilled : grp ? grp.monthlyFee : prev.tuitionBilled,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/children/${editingId}`, form);
        showToast('Данные ребёнка обновлены');
      } else {
        await api.post('/api/children', form);
        showToast('Ребёнок зачислен в детский сад');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    }
  };

  const handleDelete = async (c: Child) => {
    if (!window.confirm(`Удалить карточку ребёнка «${c.fullName}»?`)) return;
    try {
      await api.delete(`/api/children/${c.id}`);
      showToast('Карточка удалена');
      loadData();
    } catch {
      showToast('Не удалось удалить', 'error');
    }
  };

  const openPayModal = (c: Child) => {
    setPayChild(c);
    setPayForm({
      amount: c.debt > 0 ? c.debt : c.monthlyFee,
      method: 'card',
      billingMonth: new Date().toISOString().slice(0, 7),
      comment: 'Оплата абонемента',
    });
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payChild) return;
    try {
      await api.post('/api/payments', {
        childId: payChild.id,
        amount: Number(payForm.amount),
        method: payForm.method,
        billingMonth: payForm.billingMonth,
        comment: payForm.comment,
      });
      showToast(`Платёж на ${formatCurrency(payForm.amount)} принят и зачислен в кассу`);
      setPayChild(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка оплаты', 'error');
    }
  };

  const filtered = children.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.parentName.toLowerCase().includes(q) ||
      c.parentPhone.toLowerCase().includes(q);
    const matchesGroup = groupFilter === 'all' || String(c.groupId) === groupFilter;
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesQ && matchesGroup && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по ФИО ребёнка, родителю или телефону..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Все группы</option>
            {groups.map((g) => (
              <option key={g.id} value={String(g.id)}>{g.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Все статусы</option>
            <option value="active">Активные</option>
            <option value="paused">Отпуск / пауза</option>
            <option value="graduated">Выпускник</option>
          </select>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Добавить ребёнка
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Ребёнок</th>
                <th className="py-3.5 px-4">Группа</th>
                <th className="py-3.5 px-4">Родитель и контакты</th>
                <th className="py-3.5 px-4">Аллергии</th>
                <th className="py-3.5 px-4">Баланс / Долг</th>
                <th className="py-3.5 px-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Загрузка...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Ничего не найдено</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-2xl text-white font-black text-xs flex items-center justify-center shrink-0"
                          style={{ backgroundColor: c.avatarColor }}
                        >
                          {c.fullName.split(' ').slice(0, 2).map((n) => n[0]).join('')}
                        </div>
                        <div>
                          <Link
                            to={`/admin/children/${c.id}`}
                            className="font-bold text-slate-900 hover:text-amber-600 transition-colors"
                          >
                            {c.fullName}
                          </Link>
                          <div className="text-xs text-slate-500">{calculateAgeLabel(c.birthDate)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-slate-700 text-xs font-bold">
                        {c.groupName || 'Без группы'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{c.parentName}</div>
                      <div className="text-xs text-slate-500 font-mono-num">{c.parentPhone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {c.allergies && c.allergies !== 'Нет' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                          <AlertCircle className="w-3.5 h-3.5" /> {c.allergies}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Нет</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {c.debt > 0 ? (
                        <span className="font-mono-num font-bold text-rose-600">
                          Долг {formatCurrency(c.debt)}
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                          Оплачено
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/children/${c.id}`}
                          className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                          title="Карточка ребёнка"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => openPayModal(c)}
                          className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                          title="Принять оплату"
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"
                          title="Редактировать"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                          title="Удалить"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Child Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Редактирование карточки ребёнка' : 'Зачисление нового ребёнка'}
        size="lg"
      >
        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">ФИО ребёнка *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              placeholder="Иванов Артём Сергеевич"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Дата рождения *</label>
            <input
              type="date"
              required
              value={form.birthDate}
              onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Пол</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as 'boy' | 'girl' })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="boy">Мальчик</option>
              <option value="girl">Девочка</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Группа</label>
            <select
              value={form.groupId}
              onChange={(e) => handleGroupSelectChange(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="">Без группы</option>
              {groups.map((g) => (
                <option key={g.id} value={String(g.id)}>{g.name} ({g.ageRange})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Статус</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'paused' | 'graduated' })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            >
              <option value="active">Активен</option>
              <option value="paused">На паузе / отпуск</option>
              <option value="graduated">Выпускник</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">ФИО родителя *</label>
            <input
              required
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Телефон родителя *</label>
            <input
              required
              value={form.parentPhone}
              onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Telegram родителя</label>
            <input
              value={form.parentTelegram}
              onChange={(e) => setForm({ ...form, parentTelegram: e.target.value })}
              placeholder="@username"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Email родителя</label>
            <input
              type="email"
              value={form.parentEmail}
              onChange={(e) => setForm({ ...form, parentEmail: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Абонемент (₽/мес)</label>
            <input
              type="number"
              value={form.monthlyFee}
              onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Начислено всего (₽)</label>
            <input
              type="number"
              value={form.tuitionBilled}
              onChange={(e) => setForm({ ...form, tuitionBilled: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Аллергии</label>
            <input
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Адрес</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Медицинские заметки / особенности</label>
            <textarea
              rows={2}
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-bold cursor-pointer">
              Отмена
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer">
              {editingId ? 'Сохранить изменения' : 'Зачислить ребёнка'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Payment Modal */}
      <Modal
        open={Boolean(payChild)}
        onClose={() => setPayChild(null)}
        title="Фиксация оплаты"
        subtitle={payChild ? `Ребёнок: ${payChild.fullName}` : ''}
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Сумма оплаты (₽)</label>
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
              <label className="block text-xs font-bold text-slate-600 mb-1">Способ оплаты</label>
              <select
                value={payForm.method}
                onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="card">Банковская карта</option>
                <option value="transfer">Перевод / СБП</option>
                <option value="cash">Наличные (в кассу)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Расчётный месяц</label>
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
            Провести платёж
          </button>
        </form>
      </Modal>
    </div>
  );
}
