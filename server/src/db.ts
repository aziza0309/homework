import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.resolve(process.cwd(), 'server', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const dbPath = path.join(dataDir, 'kindergarten.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      age_range TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 15,
      monthly_fee INTEGER NOT NULL DEFAULT 35000,
      room TEXT NOT NULL DEFAULT '',
      teacher_id INTEGER,
      color TEXT NOT NULL DEFAULT '#F59E0B',
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL DEFAULT 'pedagogy',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      experience_years INTEGER NOT NULL DEFAULT 1,
      education TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      salary INTEGER NOT NULL DEFAULT 50000,
      group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
      show_on_landing INTEGER NOT NULL DEFAULT 1,
      photo_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      hired_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS children (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      birth_date TEXT NOT NULL,
      gender TEXT NOT NULL DEFAULT 'boy',
      group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
      parent_name TEXT NOT NULL,
      parent_phone TEXT NOT NULL,
      parent_email TEXT NOT NULL DEFAULT '',
      parent_telegram TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      allergies TEXT NOT NULL DEFAULT '',
      medical_notes TEXT NOT NULL DEFAULT '',
      monthly_fee INTEGER NOT NULL DEFAULT 35000,
      tuition_billed INTEGER NOT NULL DEFAULT 35000,
      status TEXT NOT NULL DEFAULT 'active',
      enrolled_at TEXT NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT '#F59E0B'
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      method TEXT NOT NULL DEFAULT 'card',
      category TEXT NOT NULL DEFAULT 'tuition',
      billing_month TEXT NOT NULL,
      paid_at TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'supplies',
      amount INTEGER NOT NULL,
      method TEXT NOT NULL DEFAULT 'transfer',
      spent_at TEXT NOT NULL,
      responsible TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'шт.',
      condition TEXT NOT NULL DEFAULT 'good',
      location TEXT NOT NULL DEFAULT '',
      responsible TEXT NOT NULL DEFAULT '',
      unit_price INTEGER NOT NULL DEFAULT 0,
      last_audit_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_of_week INTEGER NOT NULL,
      meal_type TEXT NOT NULL,
      dish_name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      calories INTEGER NOT NULL DEFAULT 250,
      allergens TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'creative',
      group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
      teacher_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
      day_of_week INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      room TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'present',
      note TEXT NOT NULL DEFAULT '',
      UNIQUE(child_id, date)
    );

    CREATE TABLE IF NOT EXISTS cashbox_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      account TEXT NOT NULL,
      amount INTEGER NOT NULL,
      description TEXT NOT NULL,
      reference_type TEXT,
      reference_id INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enrollment_leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      child_name TEXT NOT NULL,
      child_age TEXT NOT NULL,
      preferred_group TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS telegram_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      bot_username TEXT NOT NULL DEFAULT '@SunnyIslandKinderBot',
      bot_token TEXT NOT NULL DEFAULT '',
      default_chat_id TEXT NOT NULL DEFAULT '-100198452310',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      notify_new_lead INTEGER NOT NULL DEFAULT 1,
      notify_payment INTEGER NOT NULL DEFAULT 1,
      notify_debt_reminder INTEGER NOT NULL DEFAULT 1,
      notify_daily_report INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS telegram_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      direction TEXT NOT NULL DEFAULT 'outgoing',
      chat_id TEXT NOT NULL,
      recipient TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'simulated',
      created_at TEXT NOT NULL
    );
  `);

  db.prepare("UPDATE telegram_config SET bot_token = '' WHERE bot_token <> ''").run();
  seedIfEmpty();
}

function formatDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function formatMonthOffset(monthsOffset: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + monthsOffset);
  return d.toISOString().slice(0, 7);
}

function seedIfEmpty(): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM groups').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const currentMonth = formatMonthOffset(0);
  const prevMonth = formatMonthOffset(-1);
  const twoMonthsAgo = formatMonthOffset(-2);
  const today = formatDateOffset(0);

  // 1. Groups
  const insertGroup = db.prepare(`
    INSERT INTO groups (name, age_range, capacity, monthly_fee, room, teacher_id, color, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const g1 = Number(insertGroup.run('Капельки', '1.5–3 года', 12, 34000, 'Каб. 101 (1 этаж)', null, '#F59E0B', 'Мягкая адаптация, сенсорика, развитие речи и мелкой моторики.').lastInsertRowid);
  const g2 = Number(insertGroup.run('Ромашки', '3–4 года', 15, 36000, 'Каб. 102 (1 этаж)', null, '#10B981', 'Игровое познание мира, Монтессори-среда, первые проекты и дружба.').lastInsertRowid);
  const g3 = Number(insertGroup.run('Звёздочки', '4–5 лет', 16, 38000, 'Каб. 201 (2 этаж)', null, '#3B82F6', 'Билингвальный английский, творческая лаборатория, логика и музыка.').lastInsertRowid);
  const g4 = Number(insertGroup.run('Эрудиты', '5–7 лет', 16, 40000, 'Каб. 202 (2 этаж)', null, '#8B5CF6', 'Подготовка к школе, робототехника, чтение, математика и риторика.').lastInsertRowid);

  // 2. Staff
  const insertStaff = db.prepare(`
    INSERT INTO staff (full_name, role, department, phone, email, experience_years, education, bio, salary, group_id, show_on_landing, photo_url, status, hired_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const s1 = Number(insertStaff.run(
    'Елена Викторовна Соколова',
    'Старший воспитатель',
    'pedagogy',
    '+7 (916) 442-18-09',
    'e.sokolova@sunnyisland.ru',
    11,
    'МПГУ, Дошкольная педагогика и психология',
    'Сертифицированный Монтессори-педагог. Создаёт тёплую и безопасную атмосферу для мягкой адаптации малышей.',
    85000, g1, 1, '/illustrations/staff-1.svg', 'active', '2021-08-15'
  ).lastInsertRowid);
  const s2 = Number(insertStaff.run(
    'Анна Сергеевна Морозова',
    'Воспитатель группы «Ромашки»',
    'pedagogy',
    '+7 (925) 310-44-27',
    'a.morozova@sunnyisland.ru',
    8,
    'РГПУ им. Герцена, Педагогическое образование',
    'Автор игровых методик по развитию речи и эмоционального интеллекта у детей 3–4 лет.',
    76000, g2, 1, '/illustrations/staff-2.svg', 'active', '2022-03-01'
  ).lastInsertRowid);
  const s3 = Number(insertStaff.run(
    'Мария Алексеевна Волкова',
    'Педагог-билингв (English)',
    'specialists',
    '+7 (903) 788-12-55',
    'm.volkova@sunnyisland.ru',
    7,
    'МГЛУ, Лингвистика и межкультурная коммуникация',
    'Погружает детей в естественную языковую среду через театр, песенки и повседневное общение.',
    82000, g3, 1, '/illustrations/staff-3.svg', 'active', '2022-09-10'
  ).lastInsertRowid);
  const s4 = Number(insertStaff.run(
    'Дмитрий Олегович Новиков',
    'Преподаватель логики и робототехники',
    'specialists',
    '+7 (915) 604-90-33',
    'd.novikov@sunnyisland.ru',
    6,
    'МГТУ им. Баумана, Прикладная математика',
    'Учит будущих первоклассников конструировать, мыслить алгоритмически и решать логические задачи в игре.',
    84000, g4, 1, '/illustrations/staff-4.svg', 'active', '2023-01-20'
  ).lastInsertRowid);
  const s5 = Number(insertStaff.run(
    'Ольга Николаевна Крылова',
    'Логопед-дефектолог',
    'specialists',
    '+7 (926) 519-73-41',
    'o.krylova@sunnyisland.ru',
    12,
    'МГППУ, Специальное (дефектологическое) образование',
    'Проводит индивидуальные и подгрупповые занятия по постановке звуков, артикуляции и чистоте речи.',
    78000, null, 1, '/illustrations/staff-5.svg', 'active', '2021-11-05'
  ).lastInsertRowid);
  const s6 = Number(insertStaff.run(
    'Ирина Павловна Белова',
    'Шеф-повар детского питания',
    'kitchen',
    '+7 (909) 220-11-64',
    'kitchen@sunnyisland.ru',
    14,
    'Колледж пищевых технологий, Диетология ДДУ',
    'Готовит сбалансированные 5-разовые блюда из фермерских продуктов с учётом аллергий и норм СанПиН.',
    70000, null, 0, '/illustrations/staff-6.svg', 'active', '2021-09-01'
  ).lastInsertRowid);

  // Assign main teachers back to groups
  db.prepare('UPDATE groups SET teacher_id = ? WHERE id = ?').run(s1, g1);
  db.prepare('UPDATE groups SET teacher_id = ? WHERE id = ?').run(s2, g2);
  db.prepare('UPDATE groups SET teacher_id = ? WHERE id = ?').run(s3, g3);
  db.prepare('UPDATE groups SET teacher_id = ? WHERE id = ?').run(s4, g4);

  // 3. Children (12 realistic profiles, some paid in full, some with debt!)
  const insertChild = db.prepare(`
    INSERT INTO children (
      full_name, birth_date, gender, group_id, parent_name, parent_phone, parent_email, parent_telegram,
      address, allergies, medical_notes, monthly_fee, tuition_billed, status, enrolled_at, avatar_color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const childrenData = [
    ['Артём Михайлович Петров', '2024-02-14', 'boy', g1, 'Екатерина Петрова', '+7 (916) 234-55-11', 'petrova@mail.ru', '@katya_petrova', 'ул. Солнечная, д. 12, кв. 45', 'Нет', 'Группа крови II+', 34000, 68000, 'active', '2025-09-01', '#F59E0B'],
    ['Милана Андреевна Смирнова', '2023-11-03', 'girl', g1, 'Антон Смирнов', '+7 (926) 881-20-34', 'smirnov.a@gmail.com', '@anton_smirnov', 'пр. Мира, д. 84, кв. 12', 'Лактоза (умеренно)', 'Безмолочная диета на полдник', 34000, 68000, 'active', '2025-10-12', '#EC4899'],
    ['Лев Денисович Кузнецов', '2023-08-19', 'boy', g1, 'Марина Кузнецова', '+7 (903) 512-77-90', 'marina.k@yandex.ru', '@marina_kuz', 'ул. Парковая, д. 5, кв. 88', 'Нет', 'Прививки по графику', 34000, 68000, 'active', '2025-09-15', '#3B82F6'],
    ['София Дмитриевна Зайцева', '2022-05-22', 'girl', g2, 'Дмитрий Зайцев', '+7 (915) 709-31-40', 'zaitsev.d@inbox.ru', '@dm_zaitsev', 'ул. Лесная, д. 18, кв. 3', 'Цитрусовые', 'Заменять апельсины на зелёные яблоки', 36000, 72000, 'active', '2024-09-01', '#10B981'],
    ['Максим Егорович Иванов', '2022-09-08', 'boy', g2, 'Ольга Иванова', '+7 (925) 440-19-82', 'ivanova.olga@gmail.com', '@olga_iv', 'ул. Садовая, д. 9, кв. 102', 'Нет', 'Занимается плаванием', 36000, 72000, 'active', '2024-11-10', '#6366F1'],
    ['Алиса Романовна Орлова', '2022-04-17', 'girl', g2, 'Роман Орлов', '+7 (910) 339-48-22', 'orlov.r@bk.ru', '@roman_orlov', 'бул. Сиреневый, д. 24, кв. 67', 'Орехи (строго!)', 'Эпипен в медкабинете на всякий случай', 36000, 72000, 'active', '2024-09-05', '#F97316'],
    ['Тимофей Сергеевич Лебедев', '2021-07-30', 'boy', g3, 'Наталья Лебедева', '+7 (916) 901-12-78', 'lebedeva.n@mail.ru', '@nata_lebed', 'ул. Цветочная, д. 3, кв. 19', 'Нет', 'Рекомендован логопед 2 раза/нед', 38000, 76000, 'active', '2024-02-01', '#0EA5E9'],
    ['Ева Алексеевна Козлова', '2021-03-11', 'girl', g3, 'Алексей Козлов', '+7 (926) 615-04-99', 'kozlov.alex@yandex.ru', '@alex_kozlov', 'ул. Набережная, д. 31, кв. 54', 'Нет', 'Отличное зрение, активная', 38000, 76000, 'active', '2023-09-01', '#A855F7'],
    ['Даниил Артёмович Попов', '2021-10-25', 'boy', g3, 'Светлана Попова', '+7 (905) 774-63-15', 'popova.sv@gmail.com', '@sveta_popova', 'пр. Победы, д. 41, кв. 11', 'Мёд', 'Исключить мёд из выпечки', 38000, 76000, 'active', '2024-04-14', '#14B8A6'],
    ['Варвара Ильинична Морозова', '2020-06-12', 'girl', g4, 'Илья Морозов', '+7 (917) 328-95-01', 'morozov.i@ya.ru', '@ilya_moroz', 'ул. Академика Королёва, д. 7, кв. 91', 'Нет', 'Готова к олимпиадной математике', 40000, 80000, 'active', '2023-09-01', '#E11D48'],
    ['Кирилл Владимирович Соловьёв', '2020-02-28', 'boy', g4, 'Татьяна Соловьёва', '+7 (929) 114-56-30', 'solovyeva.t@mail.ru', '@tanya_sol', 'ул. Гагарина, д. 16, кв. 28', 'Нет', 'Носит очки на чтении', 40000, 80000, 'active', '2023-09-10', '#2563EB'],
    ['Полина Максимовна Громова', '2020-08-05', 'girl', g4, 'Максим Громов', '+7 (916) 842-71-05', 'gromov.m@gmail.com', '@max_gromov', 'ул. Берёзовая, д. 2, кв. 14', 'Клубника', 'Любит хореографию и лепку', 40000, 80000, 'active', '2024-01-15', '#D97706'],
  ];

  const childIds: number[] = [];
  for (const row of childrenData) {
    const id = Number(insertChild.run(...row).lastInsertRowid);
    childIds.push(id);
  }

  // 4. Payments & Cashbox Transactions (create realistic past & current month payments, leaving 3 debtors!)
  const insertPayment = db.prepare(`
    INSERT INTO payments (child_id, amount, method, category, billing_month, paid_at, comment)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCashbox = db.prepare(`
    INSERT INTO cashbox_transactions (type, account, amount, description, reference_type, reference_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const addSeedPayment = (
    childIdx: number,
    amount: number,
    method: 'cash' | 'card' | 'transfer',
    category: 'tuition' | 'extra' | 'deposit',
    month: string,
    paidAt: string,
    comment: string
  ) => {
    const childId = childIds[childIdx];
    const childName = childrenData[childIdx][0] as string;
    const pid = Number(insertPayment.run(childId, amount, method, category, month, paidAt, comment).lastInsertRowid);
    insertCashbox.run('income', method, amount, `Оплата: ${childName} (${month})`, 'payment', pid, `${paidAt}T10:30:00`);
  };

  // Two months ago / prev month + current month payments
  // Child 0: paid 68000 (0 debt)
  addSeedPayment(0, 34000, 'card', 'tuition', prevMonth, formatDateOffset(-28), 'Абонемент за прошлый месяц');
  addSeedPayment(0, 34000, 'card', 'tuition', currentMonth, formatDateOffset(-4), 'Оплата картой через терминал');
  // Child 1: paid 50000 (debt 18000!)
  addSeedPayment(1, 34000, 'transfer', 'tuition', prevMonth, formatDateOffset(-26), 'Банковский перевод');
  addSeedPayment(1, 16000, 'cash', 'tuition', currentMonth, formatDateOffset(-2), 'Частичная оплата наличными');
  // Child 2: paid 68000 (0 debt)
  addSeedPayment(2, 34000, 'transfer', 'tuition', prevMonth, formatDateOffset(-25), 'Перевод по СБП');
  addSeedPayment(2, 34000, 'transfer', 'tuition', currentMonth, formatDateOffset(-5), 'Перевод по СБП');
  // Child 3: paid 72000 (0 debt)
  addSeedPayment(3, 36000, 'card', 'tuition', prevMonth, formatDateOffset(-29), 'Оплата картой');
  addSeedPayment(3, 36000, 'card', 'tuition', currentMonth, formatDateOffset(-3), 'Оплата картой');
  // Child 4: paid 36000 (debt 36000!)
  addSeedPayment(4, 36000, 'cash', 'tuition', prevMonth, formatDateOffset(-27), 'Наличными в кассу');
  // Child 5: paid 72000 (0 debt)
  addSeedPayment(5, 36000, 'transfer', 'tuition', prevMonth, formatDateOffset(-24), 'Безналичный расчёт');
  addSeedPayment(5, 36000, 'transfer', 'tuition', currentMonth, formatDateOffset(-1), 'Безналичный расчёт');
  // Child 6: paid 76000 (0 debt)
  addSeedPayment(6, 38000, 'card', 'tuition', prevMonth, formatDateOffset(-26), 'Эквайринг');
  addSeedPayment(6, 38000, 'card', 'tuition', currentMonth, formatDateOffset(-6), 'Эквайринг');
  // Child 7: paid 56000 (debt 20000!)
  addSeedPayment(7, 38000, 'cash', 'tuition', prevMonth, formatDateOffset(-23), 'Наличные');
  addSeedPayment(7, 18000, 'card', 'tuition', currentMonth, formatDateOffset(-3), 'Предоплата за месяц');
  // Child 8: paid 76000 (0 debt)
  addSeedPayment(8, 38000, 'transfer', 'tuition', prevMonth, formatDateOffset(-22), 'СБП');
  addSeedPayment(8, 38000, 'transfer', 'tuition', currentMonth, formatDateOffset(-2), 'СБП');
  // Child 9: paid 80000 (0 debt)
  addSeedPayment(9, 40000, 'card', 'tuition', prevMonth, formatDateOffset(-27), 'Карта Мир');
  addSeedPayment(9, 40000, 'card', 'tuition', currentMonth, formatDateOffset(-4), 'Карта Мир');
  // Child 10: paid 80000 (0 debt)
  addSeedPayment(10, 40000, 'transfer', 'tuition', prevMonth, formatDateOffset(-25), 'Расчётный счёт');
  addSeedPayment(10, 40000, 'transfer', 'tuition', currentMonth, formatDateOffset(-1), 'Расчётный счёт');
  // Child 11: paid 80000 (0 debt)
  addSeedPayment(11, 40000, 'cash', 'tuition', prevMonth, formatDateOffset(-24), 'Наличные');
  addSeedPayment(11, 40000, 'card', 'tuition', currentMonth, formatDateOffset(0), 'Оплата сегодня утром');

  // Also seed earlier historical cashbox / revenue / expenses so Analytics 3-month chart looks rich!
  const insertExpense = db.prepare(`
    INSERT INTO expenses (title, category, amount, method, spent_at, responsible, comment)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const addSeedExpense = (
    title: string,
    category: string,
    amount: number,
    method: 'cash' | 'card' | 'transfer',
    spentAt: string,
    responsible: string,
    comment: string
  ) => {
    const eid = Number(insertExpense.run(title, category, amount, method, spentAt, responsible, comment).lastInsertRowid);
    insertCashbox.run('expense', method, amount, `Расход: ${title}`, 'expense', eid, `${spentAt}T14:00:00`);
  };

  addSeedExpense('Аренда помещения (прошлый месяц)', 'rent', 145000, 'transfer', formatDateOffset(-28), 'Директор', 'Договор аренды №14');
  addSeedExpense('Фермерские продукты (молочка и овощи)', 'food', 48500, 'transfer', formatDateOffset(-20), 'Ирина Белова', 'Поставка на 2 недели');
  addSeedExpense('Фонд оплаты труда (аванс)', 'salary', 180000, 'transfer', formatDateOffset(-15), 'Бухгалтерия', 'Выплата аванса педагогам');
  addSeedExpense('Аренда помещения (текущий месяц)', 'rent', 145000, 'transfer', formatDateOffset(-7), 'Директор', 'Платёж за текущий месяц');
  addSeedExpense('Свежие продукты, фрукты, мясо', 'food', 52400, 'card', formatDateOffset(-5), 'Ирина Белова', 'Закупка по меню недели');
  addSeedExpense('Коммунальные услуги и охрана', 'utilities', 26800, 'transfer', formatDateOffset(-4), 'Администратор', 'Электричество, вода, видеонаблюдение');
  addSeedExpense('Канцелярия, гуашь, глина для лепки', 'supplies', 14200, 'cash', formatDateOffset(-2), 'Анна Морозова', 'Для творческой мастерской');
  addSeedExpense('Набор конструкторов LEGO Education', 'equipment', 22500, 'card', formatDateOffset(-1), 'Дмитрий Новиков', 'Для группы Эрудиты');

  // Seed starting cashbox capital
  insertCashbox.run('income', 'cash', 35000, 'Разменный фонд и остаток кассы на начало периода', 'manual', null, `${twoMonthsAgo}-01T09:00:00`);
  insertCashbox.run('income', 'transfer', 180000, 'Переходящий остаток на расчётном счёте', 'manual', null, `${twoMonthsAgo}-01T09:05:00`);

  // 5. Inventory
  const insertInventory = db.prepare(`
    INSERT INTO inventory (name, category, quantity, unit, condition, location, responsible, unit_price, last_audit_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const inventorySeed = [
    ['Детские кроватки из массива бука', 'Мебель', 28, 'шт.', 'excellent', 'Спальни 1 и 2 этажа', 'Елена Соколова', 14500, formatDateOffset(-10)],
    ['Регулируемые столы-трапеции', 'Мебель', 16, 'шт.', 'good', 'Учебные классы', 'Анна Морозова', 8900, formatDateOffset(-10)],
    ['Материалы Монтессори (розовая башня, рамки)', 'Развитие', 14, 'набор', 'excellent', 'Каб. 102', 'Анна Морозова', 12000, formatDateOffset(-15)],
    ['Робототехнические наборы LEGO WeDo 2.0', 'Техника', 8, 'компл.', 'excellent', 'Каб. 202', 'Дмитрий Новиков', 24000, formatDateOffset(-5)],
    ['Очистители-увлажнители воздуха Dyson', 'Климат', 6, 'шт.', 'good', 'Все группы', 'Администратор', 38000, formatDateOffset(-12)],
    ['Цифровое пианино Yamaha P-125', 'Музыка', 1, 'шт.', 'excellent', 'Музыкальный зал', 'Мария Волкова', 72000, formatDateOffset(-20)],
    ['Гимнастические маты и шведские стенки', 'Спорт', 6, 'компл.', 'good', 'Спортзал', 'Дмитрий Новиков', 16500, formatDateOffset(-14)],
    ['Профессиональный пароконвектомат', 'Кухня', 1, 'шт.', 'excellent', 'Пищеблок', 'Ирина Белова', 185000, formatDateOffset(-7)],
    ['Интерактивная доска SmartBoard', 'Техника', 2, 'шт.', 'needs_repair', 'Каб. 201', 'Дмитрий Новиков', 65000, formatDateOffset(-3)],
  ];
  for (const item of inventorySeed) {
    insertInventory.run(...item);
  }

  // 6. Weekly Menu (Mon-Fri x 5 meals)
  const insertMenu = db.prepare(`
    INSERT INTO menu_items (day_of_week, meal_type, dish_name, description, calories, allergens)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const menuSeed: Array<[number, string, string, string, number, string]> = [
    // Понедельник
    [1, 'breakfast', 'Овсяная каша на топленом молоке с ягодами', 'Подаётся со сливочным маслом и тёплым какао', 290, 'Молоко, глютен'],
    [1, 'snack', 'Зелёное яблоко и груша дольками', 'Сезонные фрукты и травяной чай', 110, 'Нет'],
    [1, 'lunch', 'Крем-суп из тыквы, котлета из индейки с пюре', 'Свежий огурец и компот из шиповника', 460, 'Нет'],
    [1, 'afternoon', 'Творожная запеканка с изюмом', 'Со сметаной и домашним ягодным морсом', 240, 'Молоко, яйцо'],
    [1, 'dinner', 'Рыбное суфле на пару с брокколи', 'Нежное филе трески, цельнозерновой хлеб', 310, 'Рыба'],
    // Вторник
    [2, 'breakfast', 'Сырники из фермерского творога', 'Со сметаной, яблочным пюре и чаем с ромашкой', 310, 'Молоко, глютен, яйцо'],
    [2, 'snack', 'Банан и овсяное печенье собственной выпечки', 'Без добавленного сахара', 140, 'Глютен'],
    [2, 'lunch', 'Куриный бульон с лапшой, бефстроганов с гречкой', 'Салат из свежей капусты и моркови', 480, 'Глютен'],
    [2, 'afternoon', 'Натуральный йогурт и домашняя булочка с корицей', 'Тёплая выпечка из собственной кухни', 230, 'Молоко, глютен'],
    [2, 'dinner', 'Овощное рагу с телятиной', 'Тушёные кабачки, морковь и картофель', 320, 'Нет'],
    // Среда
    [3, 'breakfast', 'Рисовая каша с тыквой и ванилью', 'Масляный тост с сыром, цикорий с молоком', 280, 'Молоко'],
    [3, 'snack', 'Ягодный смузи и хлебцы', 'Малина, черника и кефир', 125, 'Молоко'],
    [3, 'lunch', 'Щи со сметаной, паровая котлета из кролика', 'Рис басмати и салат из томатов', 450, 'Молоко'],
    [3, 'afternoon', 'Печёное яблоко с творогом и корицей', 'Тёплый кисель из смородины', 210, 'Молоко'],
    [3, 'dinner', 'Омлет с зелёным горошком и сыром', 'Запечённый в пароконвектомате', 295, 'Яйцо, молоко'],
    // Четверг
    [4, 'breakfast', 'Гречневая каша с молоком и сливочным маслом', 'Свежая груша и какао', 285, 'Молоко'],
    [4, 'snack', 'Морковные палочки и сладкий перец', 'Плюс сливочный дип', 95, 'Молоко'],
    [4, 'lunch', 'Суп-пюре из цветной капусты, тефтели в соусе', 'Булгур и компот из сухофруктов', 470, 'Глютен'],
    [4, 'afternoon', 'Биолакт и банановый маффин', 'Домашняя выпечка на цельнозерновой муке', 245, 'Молоко, глютен, яйцо'],
    [4, 'dinner', 'Запечённая куриная грудка с цветной капустой', 'Свежий укроп и тёплый чай', 305, 'Нет'],
    // Пятница
    [5, 'breakfast', 'Пшённая каша с яблоком и маслом', 'Бутерброд с сыром, чай с лимоном', 295, 'Молоко, глютен'],
    [5, 'snack', 'Сезонные ягоды и виноград без косточек', 'Свежий фреш-микс', 115, 'Нет'],
    [5, 'lunch', 'Уха из сёмги, куриное филе с овощами аль денте', 'Витаминный салат и ягодный компот', 465, 'Рыба'],
    [5, 'afternoon', 'Ватрушка с творогом и кефир', 'Любимый пятничный полдник детей', 255, 'Молоко, глютен'],
    [5, 'dinner', 'Картофельная запеканка с нежным мясом', 'Подаётся с огурчиком', 330, 'Молоко'],
  ];
  for (const m of menuSeed) {
    insertMenu.run(...m);
  }

  // 7. Activities
  const insertActivity = db.prepare(`
    INSERT INTO activities (title, category, group_id, teacher_id, day_of_week, start_time, end_time, room)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const activitiesSeed = [
    ['Сенсорная лаборатория и пальчиковые игры', 'creative', g1, s1, 1, '09:30', '10:00', 'Каб. 101'],
    ['Ритмика и музыкальная сказка', 'music', g1, s2, 3, '10:15', '10:45', 'Муз. зал'],
    ['Монтессори-класс: математика и мир', 'logic', g2, s2, 1, '09:30', '10:15', 'Каб. 102'],
    ['Групповая логопедия «Весёлый язычок»', 'speech', g2, s5, 2, '10:30', '11:00', 'Логопед. каб.'],
    ['Playful English (игровой английский)', 'language', g3, s3, 1, '10:00', '10:45', 'Каб. 201'],
    ['Творческая студия: акварель и глина', 'creative', g3, s2, 3, '11:00', '11:45', 'Арт-студия'],
    ['Детская йога и оздоровительная гимнастика', 'sport', g3, s4, 4, '10:00', '10:45', 'Спортзал'],
    ['Робототехника LEGO WeDo', 'logic', g4, s4, 2, '09:30', '10:30', 'Каб. 202'],
    ['Подготовка к школе: чтение и логика', 'logic', g4, s4, 4, '09:30', '10:30', 'Каб. 202'],
    ['English Theatre & Speaking Club', 'language', g4, s3, 5, '10:45', '11:30', 'Каб. 201'],
    ['Английский клуб для малышей', 'language', g2, s3, 5, '09:30', '10:00', 'Каб. 102'],
  ];
  for (const a of activitiesSeed) {
    insertActivity.run(...a);
  }

  // 8. Attendance (past 5 days + today)
  const insertAttendance = db.prepare(`
    INSERT INTO attendance (child_id, date, status, note)
    VALUES (?, ?, ?, ?)
  `);
  for (let offset = -5; offset <= 0; offset++) {
    const d = formatDateOffset(offset);
    childIds.forEach((cid, idx) => {
      let st: 'present' | 'absent' | 'sick' | 'vacation' = 'present';
      let note = '';
      if (offset === 0 && idx === 3) { st = 'sick'; note = 'Лёгкий насморк, предупредили утром'; }
      else if (offset === 0 && idx === 8) { st = 'vacation'; note = 'Семейная поездка до понедельника'; }
      else if (offset === -1 && idx === 3) { st = 'sick'; note = 'Дома с мамой'; }
      else if (offset === -2 && idx === 6) { st = 'absent'; note = 'Визит к стоматологу'; }
      else if (offset === -3 && idx === 1) { st = 'absent'; note = 'Семейный день'; }
      insertAttendance.run(cid, d, st, note);
    });
  }

  // 9. Gallery
  const insertGallery = db.prepare(`
    INSERT INTO gallery_items (title, category, image_url, caption)
    VALUES (?, ?, ?, ?)
  `);
  const gallerySeed = [
    ['Светлые игровые комнаты', 'Пространство', '/illustrations/gallery-playroom.svg', 'Экологичная мебель из натурального бука и панорамные окна'],
    ['Творческая арт-мастерская', 'Занятия', '/illustrations/gallery-art.svg', 'Ежедневная лепка, живопись, музыка и театр теней'],
    ['Безопасная эко-площадка', 'Прогулки', '/illustrations/gallery-yard.svg', 'Закрытая охраняемая территория с мягким покрытием и верандами'],
    ['Робототехника и Монтессори', 'Обучение', '/illustrations/gallery-stem.svg', 'Развиваем инженерное и логическое мышление с 3 лет'],
    ['Собственная кухня и 5-разовое меню', 'Питание', '/illustrations/gallery-kitchen.svg', 'Свежие фермерские блюда с учётом индивидуальных особенностей'],
    ['Уютная комната отдыха', 'Режим дня', '/illustrations/gallery-sleep.svg', 'Ортопедические матрасы, очистители воздуха и мягкий свет'],
  ];
  for (const g of gallerySeed) {
    insertGallery.run(...g);
  }

  // 10. Enrollment Leads (from Landing)
  const insertLead = db.prepare(`
    INSERT INTO enrollment_leads (parent_name, phone, child_name, child_age, preferred_group, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertLead.run('Ксения Волкова', '+7 (916) 555-32-19', 'Миша', '3.5 года', 'Ромашки', 'Хотим записаться на экскурсию в эту пятницу утром.', 'new', `${today}T09:15:00`);
  insertLead.run('Сергей Мельников', '+7 (925) 741-88-02', 'Арина', '5 лет', 'Эрудиты', 'Интересует подготовка к школе и английский.', 'contacted', formatDateOffset(-1) + 'T16:40:00');

  // 11. Telegram Bot Config & Logs
  db.prepare(`
    INSERT INTO telegram_config (
      id, bot_username, bot_token, default_chat_id, is_enabled,
      notify_new_lead, notify_payment, notify_debt_reminder, notify_daily_report
    ) VALUES (1, '@SunnyIslandKinderBot', '', '-100198452310', 1, 1, 1, 1, 1)
  `).run();

  const insertTgLog = db.prepare(`
    INSERT INTO telegram_logs (direction, chat_id, recipient, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertTgLog.run('outgoing', '-100198452310', 'Администрация сада', '🌞 Новая заявка с лендинга: Ксения Волкова (ребёнок Миша, 3.5 года), телефон +7 (916) 555-32-19', 'simulated', `${today}T09:15:05`);
  insertTgLog.run('outgoing', '@anton_smirnov', 'Антон Смирнов', '💳 Поступила оплата 16 000 ₽ за Милану Смирнову. Спасибо!', 'simulated', formatDateOffset(-2) + 'T11:20:00');
  insertTgLog.run('incoming', '@katya_petrova', 'Екатерина Петрова', '/menu', 'simulated', formatDateOffset(-1) + 'T08:05:00');
}

export function getTodayWeekday(): number {
  const day = new Date().getDay(); // 0=Sun, 1=Mon...6=Sat
  if (day === 0 || day === 6) return 1; // Default to Monday menu on weekends for preview
  return day;
}
