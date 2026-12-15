import express, { type Request, type Response } from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { db, initDatabase, getTodayWeekday } from './db.ts';
import { dispatchTelegramNotification, getTelegramConfig, processBotCommand } from './telegram.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Helper to map snake_case DB rows to clean camelCase objects
function mapChild(r: Record<string, unknown>) {
  const billed = Number(r.tuition_billed ?? 0);
  const paid = Number(r.total_paid ?? 0);
  return {
    id: r.id,
    fullName: r.full_name,
    birthDate: r.birth_date,
    gender: r.gender,
    groupId: r.group_id,
    groupName: r.group_name ?? null,
    parentName: r.parent_name,
    parentPhone: r.parent_phone,
    parentEmail: r.parent_email,
    parentTelegram: r.parent_telegram,
    address: r.address,
    allergies: r.allergies,
    medicalNotes: r.medical_notes,
    monthlyFee: Number(r.monthly_fee ?? 0),
    tuitionBilled: billed,
    totalPaid: paid,
    debt: Math.max(0, billed - paid),
    status: r.status,
    enrolledAt: r.enrolled_at,
    avatarColor: r.avatar_color,
  };
}

function mapGroup(r: Record<string, unknown>) {
  return {
    id: r.id,
    name: r.name,
    ageRange: r.age_range,
    capacity: Number(r.capacity),
    monthlyFee: Number(r.monthly_fee),
    room: r.room,
    teacherId: r.teacher_id ?? null,
    teacherName: r.teacher_name ?? null,
    color: r.color,
    description: r.description,
    childrenCount: Number(r.children_count ?? 0),
  };
}

function mapStaff(r: Record<string, unknown>) {
  return {
    id: r.id,
    fullName: r.full_name,
    role: r.role,
    department: r.department,
    phone: r.phone,
    email: r.email,
    experienceYears: Number(r.experience_years),
    education: r.education,
    bio: r.bio,
    salary: Number(r.salary),
    groupId: r.group_id ?? null,
    groupName: r.group_name ?? null,
    showOnLanding: Boolean(r.show_on_landing),
    photoUrl: r.photo_url,
    status: r.status,
    hiredAt: r.hired_at,
  };
}

// ==================== LANDING & LEADS ====================
app.get('/api/landing', (_req: Request, res: Response) => {
  const groups = db.prepare(`
    SELECT g.*, s.full_name as teacher_name,
      (SELECT COUNT(*) FROM children c WHERE c.group_id = g.id AND c.status = 'active') as children_count
    FROM groups g
    LEFT JOIN staff s ON s.id = g.teacher_id
    ORDER BY g.id
  `).all() as Record<string, unknown>[];

  const staff = db.prepare(`
    SELECT s.*, g.name as group_name
    FROM staff s
    LEFT JOIN groups g ON g.id = s.group_id
    WHERE s.show_on_landing = 1 AND s.status = 'active'
    ORDER BY s.id
  `).all() as Record<string, unknown>[];

  const gallery = db.prepare('SELECT * FROM gallery_items ORDER BY id').all() as Array<{
    id: number; title: string; category: string; image_url: string; caption: string;
  }>;

  const activeChildrenCount = (db.prepare("SELECT COUNT(*) as c FROM children WHERE status = 'active'").get() as { c: number }).c;

  res.json({
    groups: groups.map(mapGroup),
    staff: staff.map(mapStaff),
    gallery: gallery.map((g) => ({
      id: g.id,
      title: g.title,
      category: g.category,
      imageUrl: g.image_url,
      caption: g.caption,
    })),
    stats: {
      activeChildrenCount,
      groupsCount: groups.length,
      staffCount: staff.length,
    },
  });
});

app.get('/api/leads', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM enrollment_leads ORDER BY id DESC').all() as Record<string, unknown>[];
  res.json(rows.map((r) => ({
    id: r.id,
    parentName: r.parent_name,
    phone: r.phone,
    childName: r.child_name,
    childAge: r.child_age,
    preferredGroup: r.preferred_group,
    message: r.message,
    status: r.status,
    createdAt: r.created_at,
  })));
});

app.post('/api/leads', async (req: Request, res: Response) => {
  const { parentName, phone, childName, childAge, preferredGroup = '', message = '' } = req.body;
  if (!parentName || !phone || !childName || !childAge) {
    res.status(400).json({ error: 'Заполните имя родителя, телефон, имя и возраст ребёнка' });
    return;
  }
  const createdAt = new Date().toISOString().slice(0, 19);
  const info = db.prepare(`
    INSERT INTO enrollment_leads (parent_name, phone, child_name, child_age, preferred_group, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(parentName.trim(), phone.trim(), childName.trim(), String(childAge).trim(), preferredGroup, message, createdAt);

  const cfg = getTelegramConfig();
  if (cfg.notify_new_lead) {
    const text = `🌞 Новая заявка с лендинга!\nРодитель: ${parentName}\nТелефон: ${phone}\nРебёнок: ${childName} (${childAge})\nГруппа: ${preferredGroup || 'Не указана'}\nКомментарий: ${message || '—'}`;
    await dispatchTelegramNotification('Администрация сада', text);
  }

  res.status(201).json({ id: Number(info.lastInsertRowid), status: 'new', createdAt });
});

app.patch('/api/leads/:id', (req: Request, res: Response) => {
  const { status } = req.body;
  if (!['new', 'contacted', 'enrolled'].includes(status)) {
    res.status(400).json({ error: 'Некорректный статус заявки' });
    return;
  }
  db.prepare('UPDATE enrollment_leads SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/leads/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM enrollment_leads WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== DASHBOARD ====================
app.get('/api/dashboard', (_req: Request, res: Response) => {
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);
  const wd = getTodayWeekday();

  const activeChildren = (db.prepare("SELECT COUNT(*) as c FROM children WHERE status = 'active'").get() as { c: number }).c;
  const totalCapacity = (db.prepare('SELECT COALESCE(SUM(capacity), 0) as c FROM groups').get() as { c: number }).c;
  const groupsCount = (db.prepare('SELECT COUNT(*) as c FROM groups').get() as { c: number }).c;
  const staffCount = (db.prepare("SELECT COUNT(*) as c FROM staff WHERE status = 'active'").get() as { c: number }).c;
  const presentToday = (db.prepare("SELECT COUNT(*) as c FROM attendance WHERE date = ? AND status = 'present'").get(today) as { c: number }).c;
  const attendanceMarkedToday = (db.prepare('SELECT COUNT(*) as c FROM attendance WHERE date = ?').get(today) as { c: number }).c;

  const monthlyRevenue = (db.prepare("SELECT COALESCE(SUM(amount), 0) as s FROM payments WHERE substr(paid_at, 1, 7) = ?").get(currentMonth) as { s: number }).s;
  const monthlyExpenses = (db.prepare("SELECT COALESCE(SUM(amount), 0) as s FROM expenses WHERE substr(spent_at, 1, 7) = ?").get(currentMonth) as { s: number }).s;

  const debtRows = db.prepare(`
    SELECT c.id, c.tuition_billed - COALESCE(SUM(p.amount), 0) as debt
    FROM children c
    LEFT JOIN payments p ON p.child_id = c.id
    WHERE c.status = 'active'
    GROUP BY c.id
    HAVING debt > 0
  `).all() as Array<{ id: number; debt: number }>;

  const totalDebt = debtRows.reduce((acc, r) => acc + r.debt, 0);
  const debtorsCount = debtRows.length;

  const cashboxIncome = (db.prepare("SELECT COALESCE(SUM(amount), 0) as s FROM cashbox_transactions WHERE type = 'income'").get() as { s: number }).s;
  const cashboxExpense = (db.prepare("SELECT COALESCE(SUM(amount), 0) as s FROM cashbox_transactions WHERE type = 'expense'").get() as { s: number }).s;
  const cashboxTotal = cashboxIncome - cashboxExpense;

  const newLeadsCount = (db.prepare("SELECT COUNT(*) as c FROM enrollment_leads WHERE status = 'new'").get() as { c: number }).c;

  const recentPayments = db.prepare(`
    SELECT p.*, c.full_name as child_name, g.name as group_name
    FROM payments p
    JOIN children c ON c.id = p.child_id
    LEFT JOIN groups g ON g.id = c.group_id
    ORDER BY p.paid_at DESC, p.id DESC
    LIMIT 5
  `).all() as Record<string, unknown>[];

  const recentLeads = db.prepare('SELECT * FROM enrollment_leads ORDER BY id DESC LIMIT 4').all() as Record<string, unknown>[];

  const todayMenu = db.prepare('SELECT * FROM menu_items WHERE day_of_week = ? ORDER BY id').all(wd) as Record<string, unknown>[];
  const todayActivities = db.prepare(`
    SELECT a.*, g.name as group_name, s.full_name as teacher_name
    FROM activities a
    LEFT JOIN groups g ON g.id = a.group_id
    LEFT JOIN staff s ON s.id = a.teacher_id
    WHERE a.day_of_week = ?
    ORDER BY a.start_time
  `).all(wd) as Record<string, unknown>[];

  const groupOccupancy = db.prepare(`
    SELECT g.id, g.name, g.color, g.capacity,
      (SELECT COUNT(*) FROM children c WHERE c.group_id = g.id AND c.status = 'active') as enrolled
    FROM groups g
    ORDER BY g.id
  `).all();

  res.json({
    kpis: {
      activeChildren,
      totalCapacity,
      groupsCount,
      staffCount,
      presentToday,
      attendanceMarkedToday,
      monthlyRevenue,
      monthlyExpenses,
      totalDebt,
      debtorsCount,
      cashboxTotal,
      newLeadsCount,
    },
    recentPayments: recentPayments.map((p) => ({
      id: p.id,
      childId: p.child_id,
      childName: p.child_name,
      groupName: p.group_name,
      amount: Number(p.amount),
      method: p.method,
      category: p.category,
      billingMonth: p.billing_month,
      paidAt: p.paid_at,
      comment: p.comment,
    })),
    recentLeads: recentLeads.map((r) => ({
      id: r.id,
      parentName: r.parent_name,
      phone: r.phone,
      childName: r.child_name,
      childAge: r.child_age,
      preferredGroup: r.preferred_group,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
    })),
    todayMenu: todayMenu.map((m) => ({
      id: m.id,
      dayOfWeek: m.day_of_week,
      mealType: m.meal_type,
      dishName: m.dish_name,
      description: m.description,
      calories: m.calories,
      allergens: m.allergens,
    })),
    todayActivities: todayActivities.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.category,
      groupId: a.group_id,
      groupName: a.group_name,
      teacherId: a.teacher_id,
      teacherName: a.teacher_name,
      dayOfWeek: a.day_of_week,
      startTime: a.start_time,
      endTime: a.end_time,
      room: a.room,
    })),
    groupOccupancy,
  });
});

// ==================== CHILDREN ====================
app.get('/api/children', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT c.*, g.name as group_name,
      COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.child_id = c.id), 0) as total_paid
    FROM children c
    LEFT JOIN groups g ON g.id = c.group_id
    ORDER BY c.id DESC
  `).all() as Record<string, unknown>[];
  res.json(rows.map(mapChild));
});

app.get('/api/children/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const row = db.prepare(`
    SELECT c.*, g.name as group_name,
      COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.child_id = c.id), 0) as total_paid
    FROM children c
    LEFT JOIN groups g ON g.id = c.group_id
    WHERE c.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Ребёнок не найден' });
    return;
  }

  const payments = db.prepare('SELECT * FROM payments WHERE child_id = ? ORDER BY paid_at DESC, id DESC').all(id) as Record<string, unknown>[];
  const attendance = db.prepare('SELECT * FROM attendance WHERE child_id = ? ORDER BY date DESC LIMIT 30').all(id) as Record<string, unknown>[];

  res.json({
    child: mapChild(row),
    payments: payments.map((p) => ({
      id: p.id,
      childId: p.child_id,
      amount: Number(p.amount),
      method: p.method,
      category: p.category,
      billingMonth: p.billing_month,
      paidAt: p.paid_at,
      comment: p.comment,
    })),
    attendance: attendance.map((a) => ({
      id: a.id,
      childId: a.child_id,
      date: a.date,
      status: a.status,
      note: a.note,
    })),
  });
});

app.post('/api/children', (req: Request, res: Response) => {
  const b = req.body;
  if (!b.fullName || !b.birthDate || !b.parentName || !b.parentPhone) {
    res.status(400).json({ error: 'Укажите ФИО ребёнка, дату рождения, имя и телефон родителя' });
    return;
  }
  const fee = Number(b.monthlyFee ?? 35000);
  const billed = Number(b.tuitionBilled ?? fee);
  const enrolledAt = b.enrolledAt || new Date().toISOString().slice(0, 10);
  const colors = ['#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6'];
  const avatarColor = b.avatarColor || colors[Math.floor(Math.random() * colors.length)];

  const info = db.prepare(`
    INSERT INTO children (
      full_name, birth_date, gender, group_id, parent_name, parent_phone, parent_email, parent_telegram,
      address, allergies, medical_notes, monthly_fee, tuition_billed, status, enrolled_at, avatar_color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.fullName.trim(),
    b.birthDate,
    b.gender || 'boy',
    b.groupId ? Number(b.groupId) : null,
    b.parentName.trim(),
    b.parentPhone.trim(),
    b.parentEmail || '',
    b.parentTelegram || '',
    b.address || '',
    b.allergies || 'Нет',
    b.medicalNotes || '',
    fee,
    billed,
    b.status || 'active',
    enrolledAt,
    avatarColor
  );

  const created = db.prepare(`
    SELECT c.*, g.name as group_name, 0 as total_paid
    FROM children c LEFT JOIN groups g ON g.id = c.group_id WHERE c.id = ?
  `).get(Number(info.lastInsertRowid)) as Record<string, unknown>;

  res.status(201).json(mapChild(created));
});

app.put('/api/children/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const b = req.body;
  db.prepare(`
    UPDATE children SET
      full_name = ?, birth_date = ?, gender = ?, group_id = ?,
      parent_name = ?, parent_phone = ?, parent_email = ?, parent_telegram = ?,
      address = ?, allergies = ?, medical_notes = ?, monthly_fee = ?,
      tuition_billed = ?, status = ?
    WHERE id = ?
  `).run(
    b.fullName, b.birthDate, b.gender || 'boy', b.groupId ? Number(b.groupId) : null,
    b.parentName, b.parentPhone, b.parentEmail || '', b.parentTelegram || '',
    b.address || '', b.allergies || 'Нет', b.medicalNotes || '', Number(b.monthlyFee ?? 35000),
    Number(b.tuitionBilled ?? 0), b.status || 'active', id
  );

  const updated = db.prepare(`
    SELECT c.*, g.name as group_name,
      COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.child_id = c.id), 0) as total_paid
    FROM children c LEFT JOIN groups g ON g.id = c.group_id WHERE c.id = ?
  `).get(id) as Record<string, unknown>;
  res.json(mapChild(updated));
});

app.delete('/api/children/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM children WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== GROUPS ====================
app.get('/api/groups', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT g.*, s.full_name as teacher_name,
      (SELECT COUNT(*) FROM children c WHERE c.group_id = g.id AND c.status = 'active') as children_count
    FROM groups g
    LEFT JOIN staff s ON s.id = g.teacher_id
    ORDER BY g.id
  `).all() as Record<string, unknown>[];
  res.json(rows.map(mapGroup));
});

app.post('/api/groups', (req: Request, res: Response) => {
  const b = req.body;
  if (!b.name || !b.ageRange) {
    res.status(400).json({ error: 'Укажите название группы и возрастной диапазон' });
    return;
  }
  const info = db.prepare(`
    INSERT INTO groups (name, age_range, capacity, monthly_fee, room, teacher_id, color, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.name.trim(), b.ageRange.trim(), Number(b.capacity ?? 15), Number(b.monthlyFee ?? 35000),
    b.room || '', b.teacherId ? Number(b.teacherId) : null, b.color || '#F59E0B', b.description || ''
  );
  const created = db.prepare(`
    SELECT g.*, s.full_name as teacher_name, 0 as children_count
    FROM groups g LEFT JOIN staff s ON s.id = g.teacher_id WHERE g.id = ?
  `).get(Number(info.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json(mapGroup(created));
});

app.put('/api/groups/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const b = req.body;
  db.prepare(`
    UPDATE groups SET name = ?, age_range = ?, capacity = ?, monthly_fee = ?, room = ?, teacher_id = ?, color = ?, description = ?
    WHERE id = ?
  `).run(
    b.name, b.ageRange, Number(b.capacity ?? 15), Number(b.monthlyFee ?? 35000),
    b.room || '', b.teacherId ? Number(b.teacherId) : null, b.color || '#F59E0B', b.description || '', id
  );
  const updated = db.prepare(`
    SELECT g.*, s.full_name as teacher_name,
      (SELECT COUNT(*) FROM children c WHERE c.group_id = g.id AND c.status = 'active') as children_count
    FROM groups g LEFT JOIN staff s ON s.id = g.teacher_id WHERE g.id = ?
  `).get(id) as Record<string, unknown>;
  res.json(mapGroup(updated));
});

app.delete('/api/groups/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM groups WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== PAYMENTS ====================
app.get('/api/payments', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT p.*, c.full_name as child_name, g.name as group_name
    FROM payments p
    JOIN children c ON c.id = p.child_id
    LEFT JOIN groups g ON g.id = c.group_id
    ORDER BY p.paid_at DESC, p.id DESC
  `).all() as Record<string, unknown>[];
  res.json(rows.map((p) => ({
    id: p.id,
    childId: p.child_id,
    childName: p.child_name,
    groupName: p.group_name,
    amount: Number(p.amount),
    method: p.method,
    category: p.category,
    billingMonth: p.billing_month,
    paidAt: p.paid_at,
    comment: p.comment,
  })));
});

app.post('/api/payments', async (req: Request, res: Response) => {
  const b = req.body;
  const childId = Number(b.childId);
  const amount = Number(b.amount);
  if (!childId || !amount || amount <= 0) {
    res.status(400).json({ error: 'Выберите ребёнка и укажите корректную сумму' });
    return;
  }
  const child = db.prepare('SELECT full_name, parent_name, parent_telegram FROM children WHERE id = ?').get(childId) as
    | { full_name: string; parent_name: string; parent_telegram: string }
    | undefined;
  if (!child) {
    res.status(404).json({ error: 'Ребёнок не найден' });
    return;
  }

  const method = b.method || 'card';
  const category = b.category || 'tuition';
  const paidAt = b.paidAt || new Date().toISOString().slice(0, 10);
  const billingMonth = b.billingMonth || paidAt.slice(0, 7);
  const comment = b.comment || '';

  let paymentId = 0;
  db.exec('BEGIN');
  try {
    const info = db.prepare(`
      INSERT INTO payments (child_id, amount, method, category, billing_month, paid_at, comment)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(childId, amount, method, category, billingMonth, paidAt, comment);
    paymentId = Number(info.lastInsertRowid);

    db.prepare(`
      INSERT INTO cashbox_transactions (type, account, amount, description, reference_type, reference_id, created_at)
      VALUES ('income', ?, ?, ?, 'payment', ?, ?)
    `).run(method, amount, `Оплата: ${child.full_name} (${billingMonth})`, paymentId, new Date().toISOString().slice(0, 19));

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const cfg = getTelegramConfig();
  if (cfg.notify_payment) {
    const msg = `💳 Поступила оплата ${amount.toLocaleString('ru-RU')} ₽ за ${child.full_name} (${billingMonth}). Спасибо!`;
    await dispatchTelegramNotification(child.parent_name, msg, child.parent_telegram || undefined);
  }

  res.status(201).json({ id: paymentId, childId, amount, method, category, billingMonth, paidAt, comment });
});

app.delete('/api/payments/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  db.exec('BEGIN');
  try {
    db.prepare("DELETE FROM cashbox_transactions WHERE reference_type = 'payment' AND reference_id = ?").run(id);
    db.prepare('DELETE FROM payments WHERE id = ?').run(id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true });
});

// ==================== DEBTORS (ДЕБИТОРСКАЯ ЗАДОЛЖЕННОСТЬ) ====================
app.get('/api/debtors', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT c.*, g.name as group_name,
      COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.child_id = c.id), 0) as total_paid
    FROM children c
    LEFT JOIN groups g ON g.id = c.group_id
    WHERE c.status = 'active'
    ORDER BY (c.tuition_billed - total_paid) DESC
  `).all() as Record<string, unknown>[];

  const debtors = rows.map(mapChild).filter((c) => c.debt > 0);
  res.json(debtors);
});

app.post('/api/debtors/bill-month', (req: Request, res: Response) => {
  const { childId, amount } = req.body;
  if (childId) {
    const addAmount = Number(amount);
    if (!addAmount || addAmount <= 0) {
      res.status(400).json({ error: 'Укажите сумму начисления' });
      return;
    }
    db.prepare('UPDATE children SET tuition_billed = tuition_billed + ? WHERE id = ?').run(addAmount, Number(childId));
    res.json({ ok: true, updated: 1 });
    return;
  }
  const info = db.prepare("UPDATE children SET tuition_billed = tuition_billed + monthly_fee WHERE status = 'active'").run();
  res.json({ ok: true, updated: Number(info.changes) });
});

app.post('/api/debtors/:childId/remind', async (req: Request, res: Response) => {
  const id = Number(req.params.childId);
  const child = db.prepare(`
    SELECT c.full_name, c.parent_name, c.parent_telegram, c.tuition_billed,
      COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.child_id = c.id), 0) as total_paid
    FROM children c WHERE c.id = ?
  `).get(id) as { full_name: string; parent_name: string; parent_telegram: string; tuition_billed: number; total_paid: number } | undefined;

  if (!child) {
    res.status(404).json({ error: 'Ребёнок не найден' });
    return;
  }
  const debt = Math.max(0, child.tuition_billed - child.total_paid);
  const text = `🔔 Уважаемый(ая) ${child.parent_name}! Напоминаем о задолженности за посещение детского сада «Солнечный Остров» (${child.full_name}): ${debt.toLocaleString('ru-RU')} ₽.`;
  const result = await dispatchTelegramNotification(child.parent_name, text, child.parent_telegram || undefined);
  res.json({ ok: true, ...result });
});

// ==================== EXPENSES ====================
app.get('/api/expenses', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM expenses ORDER BY spent_at DESC, id DESC').all() as Record<string, unknown>[];
  res.json(rows.map((e) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    amount: Number(e.amount),
    method: e.method,
    spentAt: e.spent_at,
    responsible: e.responsible,
    comment: e.comment,
  })));
});

app.post('/api/expenses', (req: Request, res: Response) => {
  const b = req.body;
  const amount = Number(b.amount);
  if (!b.title || !amount || amount <= 0) {
    res.status(400).json({ error: 'Укажите название и сумму расхода' });
    return;
  }
  const method = b.method || 'transfer';
  const category = b.category || 'supplies';
  const spentAt = b.spentAt || new Date().toISOString().slice(0, 10);

  let expenseId = 0;
  db.exec('BEGIN');
  try {
    const info = db.prepare(`
      INSERT INTO expenses (title, category, amount, method, spent_at, responsible, comment)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(b.title.trim(), category, amount, method, spentAt, b.responsible || '', b.comment || '');
    expenseId = Number(info.lastInsertRowid);

    db.prepare(`
      INSERT INTO cashbox_transactions (type, account, amount, description, reference_type, reference_id, created_at)
      VALUES ('expense', ?, ?, ?, 'expense', ?, ?)
    `).run(method, amount, `Расход: ${b.title.trim()}`, expenseId, new Date().toISOString().slice(0, 19));

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.status(201).json({ id: expenseId, ...b, amount, method, category, spentAt });
});

app.delete('/api/expenses/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  db.exec('BEGIN');
  try {
    db.prepare("DELETE FROM cashbox_transactions WHERE reference_type = 'expense' AND reference_id = ?").run(id);
    db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true });
});

// ==================== CASHBOX (КАССА) ====================
app.get('/api/cashbox', (_req: Request, res: Response) => {
  const txRows = db.prepare('SELECT * FROM cashbox_transactions ORDER BY created_at DESC, id DESC').all() as Record<string, unknown>[];

  const balances = { cash: 0, card: 0, transfer: 0 };
  const today = new Date().toISOString().slice(0, 10);
  let todayIncome = 0;
  let todayExpense = 0;

  for (const r of txRows) {
    const amt = Number(r.amount);
    const acc = r.account as 'cash' | 'card' | 'transfer';
    const type = r.type as 'income' | 'expense';
    if (acc in balances) {
      balances[acc] += type === 'income' ? amt : -amt;
    }
    if (String(r.created_at).startsWith(today)) {
      if (type === 'income') todayIncome += amt;
      if (type === 'expense') todayExpense += amt;
    }
  }

  res.json({
    totalBalance: balances.cash + balances.card + balances.transfer,
    balances,
    todayIncome,
    todayExpense,
    transactions: txRows.map((t) => ({
      id: t.id,
      type: t.type,
      account: t.account,
      amount: Number(t.amount),
      description: t.description,
      referenceType: t.reference_type,
      referenceId: t.reference_id,
      createdAt: t.created_at,
    })),
  });
});

app.post('/api/cashbox', (req: Request, res: Response) => {
  const { type, account, amount, description, targetAccount } = req.body;
  const numAmount = Number(amount);
  if (!numAmount || numAmount <= 0 || !description) {
    res.status(400).json({ error: 'Укажите корректную сумму и описание операции' });
    return;
  }
  const now = new Date().toISOString().slice(0, 19);

  if (type === 'transfer' && targetAccount && targetAccount !== account) {
    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO cashbox_transactions (type, account, amount, description, reference_type, reference_id, created_at)
        VALUES ('expense', ?, ?, ?, 'manual_transfer', NULL, ?)
      `).run(account, numAmount, `Перевод со счёта: ${description}`, now);
      db.prepare(`
        INSERT INTO cashbox_transactions (type, account, amount, description, reference_type, reference_id, created_at)
        VALUES ('income', ?, ?, ?, 'manual_transfer', NULL, ?)
      `).run(targetAccount, numAmount, `Пополнение переводом: ${description}`, now);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    res.status(201).json({ ok: true });
    return;
  }

  const txType = type === 'expense' ? 'expense' : 'income';
  const info = db.prepare(`
    INSERT INTO cashbox_transactions (type, account, amount, description, reference_type, reference_id, created_at)
    VALUES (?, ?, ?, ?, 'manual', NULL, ?)
  `).run(txType, account || 'cash', numAmount, description.trim(), now);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.delete('/api/cashbox/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM cashbox_transactions WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== INVENTORY ====================
app.get('/api/inventory', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM inventory ORDER BY id DESC').all() as Record<string, unknown>[];
  res.json(rows.map((i) => ({
    id: i.id,
    name: i.name,
    category: i.category,
    quantity: Number(i.quantity),
    unit: i.unit,
    condition: i.condition,
    location: i.location,
    responsible: i.responsible,
    unitPrice: Number(i.unit_price),
    lastAuditDate: i.last_audit_date,
  })));
});

app.post('/api/inventory', (req: Request, res: Response) => {
  const b = req.body;
  if (!b.name || !b.category) {
    res.status(400).json({ error: 'Укажите наименование и категорию' });
    return;
  }
  const info = db.prepare(`
    INSERT INTO inventory (name, category, quantity, unit, condition, location, responsible, unit_price, last_audit_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.name.trim(), b.category.trim(), Number(b.quantity ?? 1), b.unit || 'шт.',
    b.condition || 'good', b.location || '', b.responsible || '', Number(b.unitPrice ?? 0),
    b.lastAuditDate || new Date().toISOString().slice(0, 10)
  );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/inventory/:id', (req: Request, res: Response) => {
  const b = req.body;
  db.prepare(`
    UPDATE inventory SET name = ?, category = ?, quantity = ?, unit = ?, condition = ?, location = ?, responsible = ?, unit_price = ?, last_audit_date = ?
    WHERE id = ?
  `).run(
    b.name, b.category, Number(b.quantity ?? 1), b.unit || 'шт.',
    b.condition || 'good', b.location || '', b.responsible || '', Number(b.unitPrice ?? 0),
    b.lastAuditDate || new Date().toISOString().slice(0, 10), Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/inventory/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM inventory WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== MENU ====================
app.get('/api/menu', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM menu_items ORDER BY day_of_week, id').all() as Record<string, unknown>[];
  res.json(rows.map((m) => ({
    id: m.id,
    dayOfWeek: Number(m.day_of_week),
    mealType: m.meal_type,
    dishName: m.dish_name,
    description: m.description,
    calories: Number(m.calories),
    allergens: m.allergens,
  })));
});

app.post('/api/menu', (req: Request, res: Response) => {
  const b = req.body;
  if (!b.dishName || !b.dayOfWeek || !b.mealType) {
    res.status(400).json({ error: 'Укажите день недели, приём пищи и название блюда' });
    return;
  }
  const info = db.prepare(`
    INSERT INTO menu_items (day_of_week, meal_type, dish_name, description, calories, allergens)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(Number(b.dayOfWeek), b.mealType, b.dishName.trim(), b.description || '', Number(b.calories ?? 250), b.allergens || 'Нет');
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/menu/:id', (req: Request, res: Response) => {
  const b = req.body;
  db.prepare(`
    UPDATE menu_items SET day_of_week = ?, meal_type = ?, dish_name = ?, description = ?, calories = ?, allergens = ?
    WHERE id = ?
  `).run(Number(b.dayOfWeek), b.mealType, b.dishName, b.description || '', Number(b.calories ?? 250), b.allergens || 'Нет', Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/menu/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== ACTIVITIES ====================
app.get('/api/activities', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT a.*, g.name as group_name, s.full_name as teacher_name
    FROM activities a
    LEFT JOIN groups g ON g.id = a.group_id
    LEFT JOIN staff s ON s.id = a.teacher_id
    ORDER BY a.day_of_week, a.start_time
  `).all() as Record<string, unknown>[];
  res.json(rows.map((a) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    groupId: a.group_id,
    groupName: a.group_name,
    teacherId: a.teacher_id,
    teacherName: a.teacher_name,
    dayOfWeek: Number(a.day_of_week),
    startTime: a.start_time,
    endTime: a.end_time,
    room: a.room,
  })));
});

app.post('/api/activities', (req: Request, res: Response) => {
  const b = req.body;
  if (!b.title || !b.dayOfWeek || !b.startTime || !b.endTime) {
    res.status(400).json({ error: 'Заполните название, день и время занятия' });
    return;
  }
  const info = db.prepare(`
    INSERT INTO activities (title, category, group_id, teacher_id, day_of_week, start_time, end_time, room)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.title.trim(), b.category || 'creative',
    b.groupId ? Number(b.groupId) : null,
    b.teacherId ? Number(b.teacherId) : null,
    Number(b.dayOfWeek), b.startTime, b.endTime, b.room || ''
  );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/activities/:id', (req: Request, res: Response) => {
  const b = req.body;
  db.prepare(`
    UPDATE activities SET title = ?, category = ?, group_id = ?, teacher_id = ?, day_of_week = ?, start_time = ?, end_time = ?, room = ?
    WHERE id = ?
  `).run(
    b.title, b.category || 'creative',
    b.groupId ? Number(b.groupId) : null,
    b.teacherId ? Number(b.teacherId) : null,
    Number(b.dayOfWeek), b.startTime, b.endTime, b.room || '', Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/activities/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM activities WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== STAFF ====================
app.get('/api/staff', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT s.*, g.name as group_name
    FROM staff s
    LEFT JOIN groups g ON g.id = s.group_id
    ORDER BY s.id
  `).all() as Record<string, unknown>[];
  res.json(rows.map(mapStaff));
});

app.post('/api/staff', (req: Request, res: Response) => {
  const b = req.body;
  if (!b.fullName || !b.role) {
    res.status(400).json({ error: 'Укажите ФИО и должность сотрудника' });
    return;
  }
  const avatars = ['/illustrations/staff-1.svg', '/illustrations/staff-2.svg', '/illustrations/staff-3.svg', '/illustrations/staff-4.svg', '/illustrations/staff-5.svg'];
  const photo = b.photoUrl || avatars[Math.floor(Math.random() * avatars.length)];
  const info = db.prepare(`
    INSERT INTO staff (full_name, role, department, phone, email, experience_years, education, bio, salary, group_id, show_on_landing, photo_url, status, hired_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.fullName.trim(), b.role.trim(), b.department || 'pedagogy',
    b.phone || '', b.email || '', Number(b.experienceYears ?? 1),
    b.education || '', b.bio || '', Number(b.salary ?? 60000),
    b.groupId ? Number(b.groupId) : null, b.showOnLanding ? 1 : 0,
    photo, b.status || 'active', b.hiredAt || new Date().toISOString().slice(0, 10)
  );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/staff/:id', (req: Request, res: Response) => {
  const b = req.body;
  db.prepare(`
    UPDATE staff SET
      full_name = ?, role = ?, department = ?, phone = ?, email = ?,
      experience_years = ?, education = ?, bio = ?, salary = ?,
      group_id = ?, show_on_landing = ?, photo_url = ?, status = ?
    WHERE id = ?
  `).run(
    b.fullName, b.role, b.department || 'pedagogy', b.phone || '', b.email || '',
    Number(b.experienceYears ?? 1), b.education || '', b.bio || '', Number(b.salary ?? 60000),
    b.groupId ? Number(b.groupId) : null, b.showOnLanding ? 1 : 0,
    b.photoUrl || '/illustrations/staff-1.svg', b.status || 'active', Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/staff/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM staff WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== ATTENDANCE ====================
app.get('/api/attendance', (req: Request, res: Response) => {
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  const groupId = req.query.groupId ? Number(req.query.groupId) : null;

  let query = `
    SELECT c.id as child_id, c.full_name as child_name, c.group_id, g.name as group_name,
      c.avatar_color, c.allergies,
      a.id as attendance_id, COALESCE(a.status, 'present') as status, COALESCE(a.note, '') as note,
      CASE WHEN a.id IS NULL THEN 0 ELSE 1 END as is_marked
    FROM children c
    LEFT JOIN groups g ON g.id = c.group_id
    LEFT JOIN attendance a ON a.child_id = c.id AND a.date = ?
    WHERE c.status = 'active'
  `;
  const params: (string | number)[] = [date];
  if (groupId) {
    query += ' AND c.group_id = ?';
    params.push(groupId);
  }
  query += ' ORDER BY g.id, c.full_name';

  const rows = db.prepare(query).all(...params) as Record<string, unknown>[];
  res.json(rows.map((r) => ({
    id: r.attendance_id || undefined,
    childId: r.child_id,
    childName: r.child_name,
    groupId: r.group_id,
    groupName: r.group_name,
    avatarColor: r.avatar_color,
    allergies: r.allergies,
    date,
    status: r.status,
    note: r.note,
    isMarked: Boolean(r.is_marked),
  })));
});

app.put('/api/attendance', (req: Request, res: Response) => {
  const { childId, date, status, note = '' } = req.body;
  if (!childId || !date || !status) {
    res.status(400).json({ error: 'Укажите ребёнка, дату и статус посещаемости' });
    return;
  }
  db.prepare(`
    INSERT INTO attendance (child_id, date, status, note)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(child_id, date) DO UPDATE SET status = excluded.status, note = excluded.note
  `).run(Number(childId), date, status, note);
  res.json({ ok: true });
});

app.post('/api/attendance/bulk', (req: Request, res: Response) => {
  const { date, records } = req.body as {
    date: string;
    records: Array<{ childId: number; status: string; note?: string }>;
  };
  if (!date || !Array.isArray(records)) {
    res.status(400).json({ error: 'Некорректные данные посещаемости' });
    return;
  }
  const stmt = db.prepare(`
    INSERT INTO attendance (child_id, date, status, note)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(child_id, date) DO UPDATE SET status = excluded.status, note = excluded.note
  `);
  db.exec('BEGIN');
  try {
    for (const r of records) {
      stmt.run(Number(r.childId), date, r.status, r.note || '');
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true, count: records.length });
});

// ==================== ANALYTICS ====================
app.get('/api/analytics', (_req: Request, res: Response) => {
  const months: string[] = [];
  for (let i = -3; i <= 0; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() + i);
    months.push(d.toISOString().slice(0, 7));
  }
  const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];

  const monthlyFinance = months.map((m) => {
    const rev = (db.prepare('SELECT COALESCE(SUM(amount), 0) as s FROM payments WHERE substr(paid_at, 1, 7) = ?').get(m) as { s: number }).s;
    const exp = (db.prepare('SELECT COALESCE(SUM(amount), 0) as s FROM expenses WHERE substr(spent_at, 1, 7) = ?').get(m) as { s: number }).s;
    const [, mm] = m.split('-');
    return {
      month: m,
      label: monthNames[Number(mm) - 1] || m,
      revenue: rev,
      expenses: exp,
      profit: rev - exp,
    };
  });

  const expCatLabels: Record<string, string> = {
    food: 'Питание',
    salary: 'Зарплата',
    rent: 'Аренда',
    utilities: 'Коммунальные',
    supplies: 'Хозтовары и арт',
    equipment: 'Оборудование',
    other: 'Прочее',
  };
  const expRows = db.prepare('SELECT category, SUM(amount) as total FROM expenses GROUP BY category ORDER BY total DESC').all() as Array<{ category: string; total: number }>;
  const expenseByCategory = expRows.map((r) => ({
    category: r.category,
    label: expCatLabels[r.category] || r.category,
    amount: Number(r.total),
  }));

  const payLabels: Record<string, string> = {
    card: 'Банковская карта',
    transfer: 'Перевод / СБП',
    cash: 'Наличные',
  };
  const payRows = db.prepare('SELECT method, SUM(amount) as total FROM payments GROUP BY method ORDER BY total DESC').all() as Array<{ method: string; total: number }>;
  const paymentByMethod = payRows.map((r) => ({
    method: r.method,
    label: payLabels[r.method] || r.method,
    amount: Number(r.total),
  }));

  const attRows = db.prepare(`
    SELECT date,
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
      SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
      SUM(CASE WHEN status = 'sick' THEN 1 ELSE 0 END) as sick
    FROM attendance
    GROUP BY date
    ORDER BY date DESC
    LIMIT 7
  `).all() as Array<{ date: string; present: number; absent: number; sick: number }>;

  res.json({
    monthlyFinance,
    expenseByCategory,
    paymentByMethod,
    attendanceTrend: attRows.reverse(),
  });
});

// ==================== GALLERY ====================
app.get('/api/gallery', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM gallery_items ORDER BY id').all() as Array<{
    id: number; title: string; category: string; image_url: string; caption: string;
  }>;
  res.json(rows.map((g) => ({
    id: g.id, title: g.title, category: g.category, imageUrl: g.image_url, caption: g.caption,
  })));
});

app.post('/api/gallery', (req: Request, res: Response) => {
  const { title, category, imageUrl, caption = '' } = req.body;
  if (!title || !imageUrl) {
    res.status(400).json({ error: 'Укажите название и ссылку на изображение' });
    return;
  }
  const info = db.prepare('INSERT INTO gallery_items (title, category, image_url, caption) VALUES (?, ?, ?, ?)').run(
    title.trim(), category || 'Пространство', imageUrl.trim(), caption
  );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.delete('/api/gallery/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM gallery_items WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==================== TELEGRAM BOT ====================
app.get('/api/telegram', (_req: Request, res: Response) => {
  const cfg = getTelegramConfig();
  const logs = db.prepare('SELECT * FROM telegram_logs ORDER BY id DESC LIMIT 40').all() as Record<string, unknown>[];
  res.json({
    config: {
      botUsername: cfg.bot_username,
      botToken: cfg.bot_token,
      defaultChatId: cfg.default_chat_id,
      isEnabled: Boolean(cfg.is_enabled),
      notifyNewLead: Boolean(cfg.notify_new_lead),
      notifyPayment: Boolean(cfg.notify_payment),
      notifyDebtReminder: Boolean(cfg.notify_debt_reminder),
      notifyDailyReport: Boolean(cfg.notify_daily_report),
    },
    logs: logs.map((l) => ({
      id: l.id,
      direction: l.direction,
      chatId: l.chat_id,
      recipient: l.recipient,
      message: l.message,
      status: l.status,
      createdAt: l.created_at,
    })),
  });
});

app.put('/api/telegram/config', (req: Request, res: Response) => {
  const b = req.body;
  db.prepare(`
    UPDATE telegram_config SET
      bot_username = ?, bot_token = ?, default_chat_id = ?, is_enabled = ?,
      notify_new_lead = ?, notify_payment = ?, notify_debt_reminder = ?, notify_daily_report = ?
    WHERE id = 1
  `).run(
    b.botUsername || '@SunnyIslandKinderBot',
    b.botToken || '',
    b.defaultChatId || '',
    b.isEnabled ? 1 : 0,
    b.notifyNewLead ? 1 : 0,
    b.notifyPayment ? 1 : 0,
    b.notifyDebtReminder ? 1 : 0,
    b.notifyDailyReport ? 1 : 0
  );
  res.json({ ok: true });
});

app.post('/api/telegram/send', async (req: Request, res: Response) => {
  const { recipient = 'Все родители', chatId, message } = req.body;
  if (!message) {
    res.status(400).json({ error: 'Введите текст сообщения' });
    return;
  }
  const result = await dispatchTelegramNotification(recipient, message, chatId || undefined);
  res.json({ ok: true, ...result });
});

app.post('/api/telegram/simulate', (req: Request, res: Response) => {
  const { command, senderName, chatId } = req.body;
  if (!command) {
    res.status(400).json({ error: 'Введите команду' });
    return;
  }
  const reply = processBotCommand(command, senderName || 'Администратор', chatId || '@admin_test');
  res.json({ reply });
});

// Serve static build in production if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Sunny Island Kindergarten API running at http://localhost:${PORT}`);
});
