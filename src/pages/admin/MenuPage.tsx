import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Flame, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { MEAL_LABELS, WEEKDAYS } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { MealType, MenuItem } from '@/types';

const MEAL_ORDER: MealType[] = ['breakfast', 'snack', 'lunch', 'afternoon', 'dinner'];

export default function MenuPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [activeDay, setActiveDay] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    dayOfWeek: 1,
    mealType: 'breakfast' as MealType,
    dishName: '',
    description: '',
    calories: 280,
    allergens: 'Нет',
  });

  const load = useCallback(() => {
    api
      .get<MenuItem[]>('/api/menu')
      .then(setItems)
      .catch(() => showToast('Ошибка загрузки меню', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = (mealType: MealType = 'breakfast') => {
    setEditingId(null);
    setForm({ dayOfWeek: activeDay, mealType, dishName: '', description: '', calories: 260, allergens: 'Нет' });
    setModalOpen(true);
  };

  const openEdit = (m: MenuItem) => {
    setEditingId(m.id);
    setForm({
      dayOfWeek: m.dayOfWeek,
      mealType: m.mealType,
      dishName: m.dishName,
      description: m.description,
      calories: m.calories,
      allergens: m.allergens,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/menu/${editingId}`, form);
        showToast('Блюдо обновлено');
      } else {
        await api.post('/api/menu', form);
        showToast('Блюдо добавлено в меню');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    }
  };

  const handleDelete = async (m: MenuItem) => {
    if (!window.confirm(`Удалить «${m.dishName}» из меню?`)) return;
    try {
      await api.delete(`/api/menu/${m.id}`);
      showToast('Блюдо удалено');
      load();
    } catch {
      showToast('Ошибка удаления', 'error');
    }
  };

  const dayItems = items.filter((m) => m.dayOfWeek === activeDay);
  const totalCalories = dayItems.reduce((s, m) => s + m.calories, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-3xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((day) => (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeDay === day
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-[#FDFBF7] border border-stone-200 text-slate-600 hover:bg-stone-100'
              }`}
            >
              {WEEKDAYS[day]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 text-xs font-extrabold font-mono-num">
            <Flame className="w-4 h-4 text-amber-600" /> {totalCalories} ккал/день
          </div>
          <button
            onClick={() => openCreate()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Добавить блюдо
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {MEAL_ORDER.map((mealType) => {
          const meta = MEAL_LABELS[mealType];
          const mealsForSlot = dayItems.filter((m) => m.mealType === mealType);
          return (
            <div key={mealType} className="bg-white rounded-3xl border border-stone-200/80 p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`px-3 py-1 rounded-full border text-xs font-extrabold ${meta.color}`}>
                    {meta.label} · {meta.time}
                  </span>
                  <button
                    onClick={() => openCreate(mealType)}
                    className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-600 cursor-pointer"
                    title="Добавить в этот приём пищи"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {mealsForSlot.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Блюдо не назначено</p>
                ) : (
                  <div className="space-y-3">
                    {mealsForSlot.map((m) => (
                      <div key={m.id} className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-stone-100 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display font-black text-slate-900 text-sm leading-snug">{m.dishName}</h4>
                          <div className="flex gap-1 shrink-0">
                            <button onClick={() => openEdit(m)} className="p-1 rounded-lg hover:bg-amber-100 text-amber-700 cursor-pointer">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDelete(m)} className="p-1 rounded-lg hover:bg-rose-100 text-rose-700 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <span className="font-mono-num font-bold text-slate-600">{m.calories} ккал</span>
                          {m.allergens && m.allergens !== 'Нет' ? (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-bold">
                              <AlertCircle className="w-3 h-3" /> {m.allergens}
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">Без аллергенов</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Редактировать блюдо' : 'Новое блюдо в меню'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Приём пищи</label>
              <select
                value={form.mealType}
                onChange={(e) => setForm({ ...form, mealType: e.target.value as MealType })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                {MEAL_ORDER.map((mt) => (
                  <option key={mt} value={mt}>{MEAL_LABELS[mt].label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Название блюда *</label>
            <input
              required
              value={form.dishName}
              onChange={(e) => setForm({ ...form, dishName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Описание / состав</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Калорийность (ккал)</label>
              <input
                type="number"
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Аллергены</label>
              <input
                value={form.allergens}
                onChange={(e) => setForm({ ...form, allergens: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
            Сохранить блюдо
          </button>
        </form>
      </Modal>
    </div>
  );
}
