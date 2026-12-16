import React, { useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  Sun, LayoutDashboard, Baby, UsersRound, CalendarCheck, CreditCard,
  AlertTriangle, Wallet, Receipt, BarChart3, UtensilsCrossed, Palette,
  UserCheck, Package, Bot, ExternalLink, Menu, X
} from 'lucide-react';
import { SettingsControls } from '@/components/SettingsControls';
import { useAppSettings } from '@/context/AppSettings';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    end?: boolean;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Обзор',
    items: [
      { to: '/admin', label: 'Главная', icon: LayoutDashboard, end: true },
      { to: '/admin/analytics', label: 'Статистика', icon: BarChart3 },
    ],
  },
  {
    label: 'Дети и процесс',
    items: [
      { to: '/admin/children', label: 'Дети', icon: Baby },
      { to: '/admin/groups', label: 'Группы', icon: UsersRound },
      { to: '/admin/attendance', label: 'Посещаемость', icon: CalendarCheck },
      { to: '/admin/activities', label: 'Занятия / активности', icon: Palette },
      { to: '/admin/menu', label: 'Меню', icon: UtensilsCrossed },
    ],
  },
  {
    label: 'Финансы',
    items: [
      { to: '/admin/payments', label: 'Платежи', icon: CreditCard },
      { to: '/admin/debtors', label: 'Должники', icon: AlertTriangle },
      { to: '/admin/cashbox', label: 'Касса', icon: Wallet },
      { to: '/admin/expenses', label: 'Расходы', icon: Receipt },
    ],
  },
  {
    label: 'Ресурсы и бот',
    items: [
      { to: '/admin/staff', label: 'Сотрудники', icon: UserCheck },
      { to: '/admin/inventory', label: 'Инвентарь', icon: Package },
      { to: '/admin/telegram', label: 'Telegram-бот', icon: Bot },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  '/admin': 'Главная панель',
  '/admin/analytics': 'Статистика и аналитика',
  '/admin/children': 'Воспитанники',
  '/admin/groups': 'Возрастные группы',
  '/admin/attendance': 'Журнал посещаемости',
  '/admin/activities': 'Занятия и активности',
  '/admin/menu': 'Пятидневное меню',
  '/admin/payments': 'Учёт платежей',
  '/admin/debtors': 'Дебиторская задолженность',
  '/admin/cashbox': 'Касса и счета',
  '/admin/expenses': 'Расходы детского сада',
  '/admin/staff': 'Сотрудники и педагоги',
  '/admin/inventory': 'Инвентарь и имущество',
  '/admin/telegram': 'Telegram-бот и уведомления',
};

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { t } = useAppSettings();

  const currentTitle =
    location.pathname.startsWith('/admin/children/')
      ? 'Карточка ребёнка'
      : PAGE_TITLES[location.pathname] || 'Панель администратора';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-300">
      <div className="p-5 flex items-center justify-between border-b border-slate-800/80">
        <Link to="/admin" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-black text-white text-base leading-none">Солнечный Остров</div>
            <div className="text-[11px] text-amber-400 font-semibold mt-1">CRM Администратора</div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
              {t(group.label)}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-bold'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`
                  }
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(item.label)}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800/80">
        <Link
          to="/"
          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 transition-colors"
        >
          <span>{t('Публичный лендинг')}</span>
          <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-stone-200 text-slate-700 hover:bg-stone-100"
              aria-label="Открыть меню"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-black text-slate-900 truncate">
              {t(currentTitle)}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-slate-700 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">{t('На сайт')}</span>
            </Link>
            <div className="flex items-center gap-2 pl-2 border-l border-stone-200">
              <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-black text-xs">
                АД
              </div>
              <div className="hidden sm:block text-xs">
                <div className="font-bold text-slate-800 leading-none">{t('Администратор')}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{t('Полный доступ')}</div>
              </div>
            </div>
            <SettingsControls />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
