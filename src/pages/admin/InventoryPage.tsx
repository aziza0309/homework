import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit3, Trash2, Package, Wrench } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate, INVENTORY_CONDITION_LABELS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { InventoryCondition, InventoryItem } from '@/types';

const EMPTY_ITEM = {
  name: '',
  category: 'Мебель',
  quantity: 1,
  unit: 'шт.',
  condition: 'excellent' as InventoryCondition,
  location: '',
  responsible: '',
  unitPrice: 5000,
  lastAuditDate: new Date().toISOString().slice(0, 10),
};

export default function InventoryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_ITEM);

  const load = useCallback(() => {
    api
      .get<InventoryItem[]>('/api/inventory')
      .then(setItems)
      .catch(() => showToast('Ошибка загрузки инвентаря', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_ITEM);
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      condition: item.condition,
      location: item.location,
      responsible: item.responsible,
      unitPrice: item.unitPrice,
      lastAuditDate: item.lastAuditDate,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/inventory/${editingId}`, form);
        showToast('Позиция инвентаря обновлена');
      } else {
        await api.post('/api/inventory', form);
        showToast('Имущество добавлено на баланс');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    }
  };

  const handleDelete = async (item: InventoryItem) => {
    if (!window.confirm(`Удалить «${item.name}» из инвентаря?`)) return;
    try {
      await api.delete(`/api/inventory/${item.id}`);
      showToast('Удалено');
      load();
    } catch {
      showToast('Ошибка удаления', 'error');
    }
  };

  const filtered = items.filter((i) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || i.name.toLowerCase().includes(q) || i.location.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
    const matchC = conditionFilter === 'all' || i.condition === conditionFilter;
    return matchQ && matchC;
  });

  const totalValue = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const repairCount = items.filter((i) => i.condition === 'needs_repair' || i.condition === 'write_off').length;

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-stone-200/80 flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Позиций на учёте</div>
            <div className="font-display text-2xl font-black text-slate-900 font-mono-num">{items.length}</div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-stone-200/80">
          <div className="text-xs font-bold text-slate-400 uppercase">Балансовая стоимость</div>
          <div className="font-display text-2xl font-black text-emerald-700 mt-1 font-mono-num">
            {formatCurrency(totalValue)}
          </div>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-stone-200/80 flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Требуют ремонта / списания</div>
            <div className="font-display text-2xl font-black text-rose-600 font-mono-num">{repairCount}</div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по названию, категории или кабинету..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm"
            />
          </div>
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FDFBF7] text-sm font-semibold"
          >
            <option value="all">Любое состояние</option>
            {Object.entries(INVENTORY_CONDITION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Добавить имущество
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-extrabold uppercase text-slate-500">
                <th className="py-3.5 px-5">Наименование</th>
                <th className="py-3.5 px-4">Категория</th>
                <th className="py-3.5 px-4">Кол-во</th>
                <th className="py-3.5 px-4">Состояние</th>
                <th className="py-3.5 px-4">Локация / Ответственный</th>
                <th className="py-3.5 px-4 text-right">Сумма</th>
                <th className="py-3.5 px-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filtered.map((item) => {
                const cond = INVENTORY_CONDITION_LABELS[item.condition] || INVENTORY_CONDITION_LABELS.good;
                return (
                  <tr key={item.id} className="hover:bg-stone-50/60">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-400">Ревизия: {formatDate(item.lastAuditDate)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-slate-600">{item.category}</td>
                    <td className="py-3.5 px-4 font-mono-num font-bold text-slate-800">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${cond.badge}`}>
                        {cond.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-semibold text-slate-800">{item.location || '—'}</div>
                      <div className="text-[11px] text-slate-400">{item.responsible || 'Не назначен'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-slate-900">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => openEdit(item)} className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(item)} className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Редактировать инвентарь' : 'Новое имущество'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Наименование *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Категория *</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Состояние</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value as InventoryCondition })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                {Object.entries(INVENTORY_CONDITION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Кол-во</label>
              <input
                type="number"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Ед. изм.</label>
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Цена за ед. (₽)</label>
              <input
                type="number"
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Помещение / Кабинет</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Ответственный</label>
              <input
                value={form.responsible}
                onChange={(e) => setForm({ ...form, responsible: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            Сохранить
          </button>
        </form>
      </Modal>
    </div>
  );
}
