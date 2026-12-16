import { Router, type Request, type Response } from 'express';
import { db } from '../db.ts';
import { dispatchTelegramNotification, getTelegramConfig, processBotCommand } from '../telegram.ts';

const telegramRouter = Router();

telegramRouter.get('/', (_req: Request, res: Response) => {
  const cfg = getTelegramConfig();
  const logs = db.prepare('SELECT * FROM telegram_logs ORDER BY id DESC LIMIT 40').all() as Record<string, unknown>[];
  res.json({
    config: {
      botUsername: cfg.bot_username,
      hasBotToken: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
      defaultChatId: cfg.default_chat_id,
      isEnabled: Boolean(cfg.is_enabled),
      notifyNewLead: Boolean(cfg.notify_new_lead),
      notifyPayment: Boolean(cfg.notify_payment),
      notifyDebtReminder: Boolean(cfg.notify_debt_reminder),
      notifyDailyReport: Boolean(cfg.notify_daily_report),
    },
    logs: logs.map((log) => ({
      id: log.id,
      direction: log.direction,
      chatId: log.chat_id,
      recipient: log.recipient,
      message: log.message,
      status: log.status,
      createdAt: log.created_at,
    })),
  });
});

telegramRouter.put('/config', (req: Request, res: Response) => {
  const config = req.body && typeof req.body === 'object' ? req.body : {};
  db.prepare(`
    UPDATE telegram_config SET
      bot_username = ?, default_chat_id = ?, is_enabled = ?,
      notify_new_lead = ?, notify_payment = ?, notify_debt_reminder = ?, notify_daily_report = ?
    WHERE id = 1
  `).run(
    config.botUsername || '@SunnyIslandKinderBot',
    config.defaultChatId || '',
    config.isEnabled ? 1 : 0,
    config.notifyNewLead ? 1 : 0,
    config.notifyPayment ? 1 : 0,
    config.notifyDebtReminder ? 1 : 0,
    config.notifyDailyReport ? 1 : 0
  );
  res.json({ ok: true });
});

telegramRouter.post('/send', async (req: Request, res: Response) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { recipient = 'Все родители', chatId, message } = body;
  if (typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Введите текст сообщения' });
    return;
  }
  const result = await dispatchTelegramNotification(
    typeof recipient === 'string' ? recipient : 'Все родители',
    message.trim(),
    typeof chatId === 'string' && chatId.trim() ? chatId.trim() : undefined
  );
  res.json({ ok: true, ...result });
});

telegramRouter.post('/simulate', (req: Request, res: Response) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { command, senderName, chatId } = body;
  if (typeof command !== 'string' || !command.trim()) {
    res.status(400).json({ error: 'Введите команду' });
    return;
  }
  const reply = processBotCommand(
    command.trim(),
    typeof senderName === 'string' ? senderName : 'Администратор',
    typeof chatId === 'string' ? chatId : '@admin_test'
  );
  res.json({ reply });
});

export default telegramRouter;
