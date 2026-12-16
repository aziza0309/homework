import { db, getTodayWeekday } from './db.ts';

interface TgConfigRow {
  bot_username: string;
  bot_token: string;
  default_chat_id: string;
  is_enabled: number;
  notify_new_lead: number;
  notify_payment: number;
  notify_debt_reminder: number;
  notify_daily_report: number;
}

export function getTelegramConfig(): TgConfigRow {
  return db.prepare('SELECT * FROM telegram_config WHERE id = 1').get() as TgConfigRow;
}

export async function dispatchTelegramNotification(
  recipient: string,
  message: string,
  chatIdOverride?: string
): Promise<{ status: 'delivered' | 'simulated' | 'failed'; chatId: string }> {
  const cfg = getTelegramConfig();
  const chatId = chatIdOverride || cfg.default_chat_id || '-100198452310';
  const now = new Date().toISOString().slice(0, 19);

  let status: 'delivered' | 'simulated' | 'failed' = 'simulated';

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (cfg.is_enabled && botToken) {
    try {
      const targetChat = chatId.startsWith('@') ? chatId : chatId;
      const resp = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: targetChat,
          text: message,
        }),
      });
      status = resp.ok ? 'delivered' : 'failed';
    } catch {
      status = 'failed';
    }
  }

  db.prepare(`
    INSERT INTO telegram_logs (direction, chat_id, recipient, message, status, created_at)
    VALUES ('outgoing', ?, ?, ?, ?, ?)
  `).run(chatId, recipient, message, status, now);

  return { status, chatId };
}

export function processBotCommand(rawCommand: string, senderName = 'Родитель / Тестер', chatId = '@demo_user'): string {
  const cmd = rawCommand.trim().toLowerCase();
  const now = new Date().toISOString().slice(0, 19);

  db.prepare(`
    INSERT INTO telegram_logs (direction, chat_id, recipient, message, status, created_at)
    VALUES ('incoming', ?, ?, ?, 'simulated', ?)
  `).run(chatId, senderName, rawCommand.trim(), now);

  let reply = '';
  const today = new Date().toISOString().slice(0, 10);

  if (cmd === '/start' || cmd === '/help') {
    reply = [
      '🌞 Добро пожаловать в бот детского сада «Солнечный Остров»!',
      '',
      'Доступные команды:',
      '/menu — меню на сегодня',
      '/schedule — расписание занятий на сегодня',
      '/stats — сводка по посещаемости и саду (для админа)',
      '/debtors — список должников (для админа)',
      '/contacts — адрес и контакты сада',
    ].join('\n');
  } else if (cmd.startsWith('/menu')) {
    const wd = getTodayWeekday();
    const meals = db.prepare('SELECT meal_type, dish_name, calories FROM menu_items WHERE day_of_week = ?').all(wd) as Array<{
      meal_type: string;
      dish_name: string;
      calories: number;
    }>;
    const labels: Record<string, string> = {
      breakfast: '🥣 Завтрак',
      snack: '🍏 Второй завтрак',
      lunch: '🍲 Обед',
      afternoon: '🧁 Полдник',
      dinner: '🍽 Ужин',
    };
    const lines = meals.map((m) => `${labels[m.meal_type] || m.meal_type}: ${m.dish_name} (${m.calories} ккал)`);
    reply = lines.length
      ? `🍽 Меню на сегодня:\n\n${lines.join('\n')}`
      : 'Меню на сегодня ещё не заполнено.';
  } else if (cmd.startsWith('/schedule')) {
    const wd = getTodayWeekday();
    const acts = db.prepare(`
      SELECT a.start_time, a.end_time, a.title, g.name as group_name, a.room
      FROM activities a
      LEFT JOIN groups g ON g.id = a.group_id
      WHERE a.day_of_week = ?
      ORDER BY a.start_time
    `).all(wd) as Array<{ start_time: string; end_time: string; title: string; group_name: string | null; room: string }>;

    reply = acts.length
      ? `🎨 Занятия сегодня:\n\n` + acts.map((a) => `• ${a.start_time}–${a.end_time} | ${a.title} (${a.group_name || 'Все'}, ${a.room})`).join('\n')
      : 'На сегодня занятий не запланировано.';
  } else if (cmd.startsWith('/stats')) {
    const active = (db.prepare("SELECT COUNT(*) as c FROM children WHERE status = 'active'").get() as { c: number }).c;
    const present = (db.prepare("SELECT COUNT(*) as c FROM attendance WHERE date = ? AND status = 'present'").get(today) as { c: number }).c;
    const leads = (db.prepare("SELECT COUNT(*) as c FROM enrollment_leads WHERE status = 'new'").get() as { c: number }).c;
    reply = [
      `📊 Оперативная сводка (${today}):`,
      `• Активных воспитанников: ${active}`,
      `• Отмечены «Присутствует» сегодня: ${present}`,
      `• Новых заявок с лендинга: ${leads}`,
    ].join('\n');
  } else if (cmd.startsWith('/debtors')) {
    const debtors = db.prepare(`
      SELECT c.full_name, c.tuition_billed - COALESCE(SUM(p.amount), 0) as debt
      FROM children c
      LEFT JOIN payments p ON p.child_id = c.id
      WHERE c.status = 'active'
      GROUP BY c.id
      HAVING debt > 0
      ORDER BY debt DESC
    `).all() as Array<{ full_name: string; debt: number }>;

    if (!debtors.length) {
      reply = '✅ Задолженностей нет! Все счета оплачены.';
    } else {
      const total = debtors.reduce((s, d) => s + d.debt, 0);
      reply = `⚠️ Должники (${debtors.length} чел., всего ${total.toLocaleString('ru-RU')} ₽):\n\n` +
        debtors.map((d) => `• ${d.full_name}: ${d.debt.toLocaleString('ru-RU')} ₽`).join('\n');
    }
  } else if (cmd.startsWith('/contacts')) {
    reply = '📍 г. Москва, ул. Солнечная, д. 14\n📞 +7 (495) 987-65-43\n🕗 Пн–Пт: 07:30 – 20:00';
  } else {
    reply = `Получено сообщение: «${rawCommand}».\nВведите /help, чтобы увидеть список команд бота.`;
  }

  db.prepare(`
    INSERT INTO telegram_logs (direction, chat_id, recipient, message, status, created_at)
    VALUES ('outgoing', ?, ?, ?, 'simulated', ?)
  `).run(chatId, senderName, reply, new Date().toISOString().slice(0, 19));

  return reply;
}
