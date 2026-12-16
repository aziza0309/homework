import { getSupabaseRows, handleApiError, type ApiRequest, type ApiResponse } from '../serverless/supabase.ts';
import { requireAdminSession } from '../serverless/admin-auth.ts';

interface PaymentRow {
  amount: number;
  method: string;
  paid_at: string;
}

interface ExpenseRow {
  amount: number;
  category: string;
  spent_at: string;
}

interface AttendanceRow {
  date: string;
  status: string;
}

interface AnalyticsRequest extends ApiRequest {
  headers?: Record<string, string | string[] | undefined>;
}

const expenseLabels: Record<string, string> = {
  food: 'Питание',
  salary: 'Зарплата',
  rent: 'Аренда',
  utilities: 'Коммунальные',
  supplies: 'Хозтовары и арт',
  equipment: 'Оборудование',
  other: 'Прочее',
};

const paymentLabels: Record<string, string> = {
  card: 'Банковская карта',
  transfer: 'Перевод / СБП',
  cash: 'Наличные',
};

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default async function handler(req: AnalyticsRequest, res: ApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireAdminSession(req, res)) return;

  try {
    const [payments, expenses, attendance] = await Promise.all([
      getSupabaseRows<PaymentRow>('payments', 'amount,method,paid_at'),
      getSupabaseRows<ExpenseRow>('expenses', 'amount,category,spent_at'),
      getSupabaseRows<AttendanceRow>('attendance', 'date,status'),
    ]);

    const now = new Date();
    const months = Array.from({ length: 4 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() + index - 3, 1);
      return monthKey(date);
    });
    const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];

    const monthlyFinance = months.map((month) => {
      const revenue = payments
        .filter((payment) => payment.paid_at?.startsWith(month))
        .reduce((sum, payment) => sum + Number(payment.amount), 0);
      const monthExpenses = expenses
        .filter((expense) => expense.spent_at?.startsWith(month))
        .reduce((sum, expense) => sum + Number(expense.amount), 0);
      const monthNumber = Number(month.slice(5, 7));
      return {
        month,
        label: monthNames[monthNumber - 1] || month,
        revenue,
        expenses: monthExpenses,
        profit: revenue - monthExpenses,
      };
    });

    const expensesByCategory = new Map<string, number>();
    for (const expense of expenses) {
      expensesByCategory.set(expense.category, (expensesByCategory.get(expense.category) || 0) + Number(expense.amount));
    }
    const expenseByCategory = [...expensesByCategory.entries()]
      .map(([category, amount]) => ({ category, label: expenseLabels[category] || category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const paymentsByMethod = new Map<string, number>();
    for (const payment of payments) {
      paymentsByMethod.set(payment.method, (paymentsByMethod.get(payment.method) || 0) + Number(payment.amount));
    }
    const paymentByMethod = [...paymentsByMethod.entries()]
      .map(([method, amount]) => ({ method, label: paymentLabels[method] || method, amount }))
      .sort((a, b) => b.amount - a.amount);

    const attendanceByDate = new Map<string, { date: string; present: number; absent: number; sick: number }>();
    for (const record of attendance) {
      const date = record.date.slice(0, 10);
      const day = attendanceByDate.get(date) || { date, present: 0, absent: 0, sick: 0 };
      if (record.status === 'present') day.present += 1;
      if (record.status === 'absent') day.absent += 1;
      if (record.status === 'sick') day.sick += 1;
      attendanceByDate.set(date, day);
    }
    const attendanceTrend = [...attendanceByDate.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);

    return res.status(200).json({ monthlyFinance, expenseByCategory, paymentByMethod, attendanceTrend });
  } catch (error) {
    return handleApiError(res, error);
  }
}
