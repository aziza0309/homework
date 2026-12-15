export function formatCurrency(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatDateTime(dateTimeStr: string): string {
  if (!dateTimeStr) return '—';
  const [date, time] = dateTimeStr.split('T');
  return `${formatDate(date)}${time ? ` ${time.slice(0, 5)}` : ''}`;
}

export function calculateAgeLabel(birthDateStr: string): string {
  if (!birthDateStr) return '—';
  const birth = new Date(birthDateStr);
  const now = new Date();
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) months--;
  if (months < 0) return '0 мес.';
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) return `${remMonths} мес.`;
  const yearWord = years === 1 ? 'год' : years >= 2 && years <= 4 ? 'года' : 'лет';
  return remMonths > 0 ? `${years} ${yearWord} ${remMonths} мес.` : `${years} ${yearWord}`;
}

export const WEEKDAYS: Record<number, string> = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
};

export const WEEKDAYS_SHORT: Record<number, string> = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
};

export const MEAL_LABELS: Record<string, { label: string; time: string; color: string }> = {
  breakfast: { label: 'Завтрак', time: '08:30', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  snack: { label: 'Второй завтрак', time: '10:30', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  lunch: { label: 'Обед', time: '12:30', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  afternoon: { label: 'Полдник', time: '15:45', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  dinner: { label: 'Ужин', time: '18:00', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Наличные',
  card: 'Банковская карта',
  transfer: 'Перевод / СБП',
};

export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  food: 'Питание и продукты',
  salary: 'Зарплата',
  rent: 'Аренда помещения',
  utilities: 'Коммунальные услуги',
  supplies: 'Хозтовары и материалы',
  equipment: 'Оборудование и игрушки',
  other: 'Прочие расходы',
};

export const ACTIVITY_CATEGORY_LABELS: Record<string, { label: string; badge: string }> = {
  language: { label: 'Языки', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  creative: { label: 'Творчество', badge: 'bg-pink-50 text-pink-700 border-pink-200' },
  sport: { label: 'Спорт', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  logic: { label: 'Логика / STEM', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  music: { label: 'Музыка', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  speech: { label: 'Логопедия', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
};

export const INVENTORY_CONDITION_LABELS: Record<string, { label: string; badge: string }> = {
  excellent: { label: 'Отличное', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  good: { label: 'Хорошее', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  needs_repair: { label: 'Нужен ремонт', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  write_off: { label: 'К списанию', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};
