import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Send, Settings, MessageSquare, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/components/ui/Toast';
import type { TelegramConfig, TelegramLog } from '@/types';

interface TelegramState {
  config: TelegramConfig;
  logs: TelegramLog[];
}

export default function TelegramPage() {
  const { showToast } = useToast();
  const [state, setState] = useState<TelegramState | null>(null);
  const [config, setConfig] = useState<TelegramConfig | null>(null);
  const [broadcast, setBroadcast] = useState({ recipient: 'Все родители', chatId: '', message: '' });
  const [simInput, setSimInput] = useState('/menu');
  const [chatHistory, setChatHistory] = useState<Array<{ from: 'user' | 'bot'; text: string }>>([
    { from: 'bot', text: '🌞 Привет! Я бот сада «Солнечный Остров». Нажмите на любую команду ниже или введите свою (/menu, /schedule, /stats, /debtors).' },
  ]);

  const load = useCallback(() => {
    api
      .get<TelegramState>('/api/telegram')
      .then((res) => {
        setState(res);
        setConfig(res.config);
      })
      .catch(() => showToast('Ошибка загрузки настроек Telegram', 'error'));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    try {
      await api.put('/api/telegram/config', config);
      showToast('Настройки Telegram-бота сохранены');
      load();
    } catch {
      showToast('Не удалось сохранить настройки', 'error');
    }
  };

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcast.message.trim()) return;
    try {
      const res = await api.post<{ status: string }>('/api/telegram/send', broadcast);
      showToast(
        res.status === 'delivered'
          ? 'Сообщение доставлено через Telegram API!'
          : 'Сообщение сохранено в журнал (режим эмуляции без реального токена)'
      );
      setBroadcast({ ...broadcast, message: '' });
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка отправки', 'error');
    }
  };

  const runSimulatorCommand = async (cmdToRun?: string) => {
    const cmd = (cmdToRun ?? simInput).trim();
    if (!cmd) return;
    setChatHistory((prev) => [...prev, { from: 'user', text: cmd }]);
    if (!cmdToRun) setSimInput('');
    try {
      const res = await api.post<{ reply: string }>('/api/telegram/simulate', { command: cmd });
      setChatHistory((prev) => [...prev, { from: 'bot', text: res.reply }]);
      load();
    } catch {
      showToast('Ошибка симулятора бота', 'error');
    }
  };

  if (!config || !state) {
    return <div className="h-64 rounded-3xl bg-white border border-stone-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Bot Config & Broadcast */}
        <div className="lg:col-span-6 space-y-6">
          <form onSubmit={saveConfig} className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-black text-slate-900 text-lg">Конфигурация Telegram-бота</h2>
                  <p className="text-xs text-slate-500">Поддерживается реальный Bot API токен или встроенный симулятор</p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.isEnabled}
                  onChange={(e) => setConfig({ ...config, isEnabled: e.target.checked })}
                  className="w-4 h-4 accent-sky-600"
                />
                Активен
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Username бота</label>
                <input
                  value={config.botUsername}
                  onChange={(e) => setConfig({ ...config, botUsername: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Chat ID администрации</label>
                <input
                  value={config.defaultChatId}
                  onChange={(e) => setConfig({ ...config, defaultChatId: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Bot Token (от @BotFather, опционально)</label>
              <input
                type="password"
                value={config.botToken}
                onChange={(e) => setConfig({ ...config, botToken: e.target.value })}
                placeholder="123456789:ABCdef... (оставьте пустым для локального режима)"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
              {[
                { key: 'notifyNewLead', label: 'Заявки с лендинга' },
                { key: 'notifyPayment', label: 'Чеки об оплате' },
                { key: 'notifyDebtReminder', label: 'Напоминания о долге' },
                { key: 'notifyDailyReport', label: 'Вечерний отчёт кассы' },
              ].map((t) => (
                <label key={t.key} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDFBF7] border border-stone-200/70 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config[t.key as keyof TelegramConfig])}
                    onChange={(e) => setConfig({ ...config, [t.key]: e.target.checked })}
                    className="w-4 h-4 accent-amber-500"
                  />
                  {t.label}
                </label>
              ))}
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer">
              Сохранить настройки
            </button>
          </form>

          {/* Manual Broadcast */}
          <form onSubmit={sendBroadcast} className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
            <h3 className="font-display font-black text-slate-900 text-lg flex items-center gap-2">
              <Send className="w-5 h-5 text-amber-500" /> Отправить сообщение / рассылку
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Получатель</label>
                <input
                  value={broadcast.recipient}
                  onChange={(e) => setBroadcast({ ...broadcast, recipient: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Chat ID (опционально)</label>
                <input
                  value={broadcast.chatId}
                  onChange={(e) => setBroadcast({ ...broadcast, chatId: e.target.value })}
                  placeholder={config.defaultChatId}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm font-mono-num"
                />
              </div>
            </div>
            <div>
              <textarea
                rows={3}
                required
                value={broadcast.message}
                onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
                placeholder="Например: Уважаемые родители! Завтра в 10:00 состоится осенний утренник..."
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer">
              Отправить в Telegram
            </button>
          </form>
        </div>

        {/* Right: Interactive Bot Simulator */}
        <div className="lg:col-span-6 bg-slate-900 rounded-3xl border border-slate-800 p-5 flex flex-col justify-between text-white min-h-[520px]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display font-black text-base">{config.botUsername}</div>
                <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Интерактивный симулятор бота (живые данные БД)
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[360px] pr-1">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                    msg.from === 'user'
                      ? 'bg-sky-600 text-white rounded-br-xs'
                      : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-bl-xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex flex-wrap gap-1.5">
              {['/menu', '/schedule', '/stats', '/debtors', '/contacts', '/help'].map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runSimulatorCommand(cmd)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-mono-num font-bold cursor-pointer"
                >
                  {cmd}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSimulatorCommand();
              }}
              className="flex gap-2"
            >
              <input
                value={simInput}
                onChange={(e) => setSimInput(e.target.value)}
                placeholder="Введите команду бота..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button type="submit" className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm cursor-pointer">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6">
        <h3 className="font-display font-black text-slate-900 text-lg mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-sky-600" /> Журнал сообщений и уведомлений ({state.logs.length})
        </h3>
        <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
          {state.logs.map((log) => (
            <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full font-bold ${
                    log.direction === 'incoming' ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-800'
                  }`}>
                    {log.direction === 'incoming' ? 'Входящее' : 'Исходящее'}
                  </span>
                  <span className="font-bold text-slate-800">{log.recipient}</span>
                  <span className="text-slate-400 font-mono-num">({log.chatId})</span>
                </div>
                <div className="text-slate-600 whitespace-pre-line">{log.message}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-slate-400 font-mono-num">
                <CheckCircle2 className={`w-3.5 h-3.5 ${log.status === 'delivered' ? 'text-emerald-500' : 'text-sky-500'}`} />
                <span>{log.status === 'delivered' ? 'Доставлено' : 'Симуляция'}</span>
                <span>· {formatDateTime(log.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
