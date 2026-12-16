import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Sun, ShieldCheck, HeartHandshake, Utensils, Sparkles, MapPin, Phone, Mail, Clock,
  ArrowRight, Users, GraduationCap, Calendar, CheckCircle2, Send, LayoutDashboard,
  ChevronRight, Star, Camera, X, Menu as MenuIcon
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { SettingsControls } from '@/components/SettingsControls';
import { useAppSettings } from '@/context/AppSettings';
import type { GalleryItem, Group, StaffMember } from '@/types';

type PublicStaffMember = Pick<StaffMember, 'id' | 'fullName' | 'role' | 'experienceYears' | 'education' | 'bio' | 'groupId' | 'groupName' | 'photoUrl'>;

interface LandingPayload {
  groups: Group[];
  staff: PublicStaffMember[];
  gallery: GalleryItem[];
  stats: {
    activeChildrenCount: number;
    groupsCount: number;
    staffCount: number;
  };
}

const DAILY_SCHEDULE = [
  { time: '07:30 – 08:30', title: 'Утренний приём и зарядка', desc: 'Тёплая встреча, осмотр медсестры, мягкие игры и весёлая разминка' },
  { time: '08:30 – 09:00', title: 'Фермерский завтрак', desc: 'Каши на топлёном молоке, сырники, свежие фрукты и какао' },
  { time: '09:30 – 11:00', title: 'Развивающие занятия', desc: 'Английский, Монтессори, логопед, творчество или робототехника' },
  { time: '11:00 – 12:20', title: 'Прогулка на эко-площадке', desc: 'Подвижные игры на закрытой охраняемой территории' },
  { time: '12:30 – 15:30', title: 'Сытный обед и тихий час', desc: 'Домашний суп, горячее, сказка перед сном и крепкий дневной отдых' },
  { time: '15:45 – 20:00', title: 'Полдник, кружки и ужин', desc: 'Музыка, театр, настольные игры и прогулка до прихода родителей' },
];

export default function LandingPage() {
  const { showToast } = useToast();
  const { pathname } = useLocation();
  const { t } = useAppSettings();
  const currentPage = pathname === '/about'
    ? 'about'
    : pathname === '/gallery'
      ? 'gallery'
      : pathname === '/team'
        ? 'team'
        : pathname === '/contacts'
          ? 'contacts'
          : 'home';
  const [data, setData] = useState<LandingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [galleryCategory, setGalleryCategory] = useState('Все');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const [form, setForm] = useState({
    parentName: '',
    phone: '',
    childName: '',
    childAge: '',
    preferredGroup: '',
    message: '',
  });

  useEffect(() => {
    api
      .get<LandingPayload>('/api/landing')
      .then(setData)
      .catch(() => showToast('Не удалось загрузить данные лендинга', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const openEnrollWithGroup = (groupName?: string) => {
    setForm((prev) => ({ ...prev, preferredGroup: groupName || prev.preferredGroup }));
    setSubmittedSuccess(false);
    setEnrollOpen(true);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/leads', form);
      setSubmittedSuccess(true);
      showToast('Заявка успешно отправлена! Администратор свяжется с вами в течение 15 минут.');
      setForm({ parentName: '', phone: '', childName: '', childAge: '', preferredGroup: '', message: '' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка отправки', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['Все', ...Array.from(new Set((data?.gallery || []).map((g) => g.category)))];
  const filteredGallery = (data?.gallery || []).filter(
    (g) => galleryCategory === 'Все' || g.category === galleryCategory
  );

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-800">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#FDFBF7]/90 backdrop-blur-md border-b border-stone-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <Sun className="w-6 h-6" />
            </div>
            <div>
              <span className="font-display font-black text-lg sm:text-xl text-slate-900 tracking-tight block leading-none">
                Солнечный Остров
              </span>
              <span className="text-[11px] font-semibold text-amber-700 tracking-wide uppercase">
                {t('Частный детский сад')}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <Link to="/" className="hover:text-amber-600 transition-colors">{t('Главная')}</Link>
            <Link to="/about" className="hover:text-amber-600 transition-colors">{t('О детском саде')}</Link>
            <Link to="/gallery" className="hover:text-amber-600 transition-colors">{t('Галерея')}</Link>
            <Link to="/team" className="hover:text-amber-600 transition-colors">{t('Сотрудники')}</Link>
            <Link to="/contacts" className="hover:text-amber-600 transition-colors">{t('Контакты')}</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <SettingsControls />
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-100 text-xs font-bold transition-colors"
            >
              <LayoutDashboard className="w-4 h-4 text-amber-600" />
              <span className="hidden xl:inline">{t('Панель админа')}</span>
            </Link>
            <button
              onClick={() => openEnrollWithGroup()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
            >
              {t('Записаться')}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-xl border border-stone-200 bg-white text-slate-700"
              aria-label="Меню"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 flex flex-col gap-3 text-sm font-semibold">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-1">{t('Главная')}</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="py-1">{t('О детском саде')}</Link>
            <Link to="/gallery" onClick={() => setMobileMenuOpen(false)} className="py-1">{t('Галерея')}</Link>
            <Link to="/team" onClick={() => setMobileMenuOpen(false)} className="py-1">{t('Сотрудники')}</Link>
            <Link to="/contacts" onClick={() => setMobileMenuOpen(false)} className="py-1">{t('Контакты')}</Link>
            <Link to="/admin" className="inline-flex items-center gap-2 py-2 text-amber-700 font-bold">
              <LayoutDashboard className="w-4 h-4" /> {t('Панель администратора')}
            </Link>
          </div>
        )}
      </header>

      {/* SECTION 1: ГЛАВНАЯ (HERO) */}
      {currentPage === 'home' && (
      <section id="hero" className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-200/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-40 -left-24 w-80 h-80 bg-emerald-200/35 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100/80 border border-amber-200 text-amber-900 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                {t('Лицензированный частный сад · Набор на 2026/27 год открыт')}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-black text-slate-900 leading-[1.08] tracking-tight">
                {t('Пространство счастливого детства от')}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600">
                  {t('1,5 до 7 лет')}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {t('Камерные группы до 15 детей, билингвальная среда, Монтессори-подход, собственная кухня и заботливые педагоги. Место, куда ребёнок бежит с улыбкой каждое утро.')}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={() => openEnrollWithGroup()}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold shadow-lg shadow-amber-500/25 transition-all cursor-pointer"
                >
                  {t('Записаться на экскурсию')}
                  <ChevronRight className="w-5 h-5" />
                </button>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white border border-stone-300 hover:border-amber-400 text-slate-800 font-bold transition-colors"
                >
                  {t('Узнать о программах')}
                </Link>
              </div>

              {/* Live metrics from DB */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-stone-200/80 max-w-lg">
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-slate-900 font-mono-num">
                    {data?.stats.activeChildrenCount ?? 12}+
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">{t('Счастливых детей в саду')}</div>
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-emerald-600 font-mono-num">
                    {data?.stats.groupsCount ?? 4}
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">{t('Возрастных группы')}</div>
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-amber-600 font-mono-num">
                    5×
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">{t('Питание со своей кухни')}</div>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase */}
            <div className="lg:col-span-6">
              <div className="relative bg-white rounded-[32px] p-4 sm:p-5 border border-stone-200/80 shadow-2xl shadow-stone-300/30">
                <div className="rounded-[24px] overflow-hidden bg-amber-50 aspect-[16/11]">
                  <img
                    src="/illustrations/gallery-playroom.svg"
                    alt="Игровая комната Солнечный Остров"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Floating card 1 */}
                <div className="hidden sm:flex items-center gap-3 absolute -bottom-5 -left-5 bg-white px-4 py-3 rounded-2xl shadow-xl border border-stone-100 animate-float-slow">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">100% безопасность</div>
                    <div className="text-[11px] text-slate-500">Видеонаблюдение и медсестра</div>
                  </div>
                </div>

                {/* Floating card 2 */}
                <div className="hidden sm:flex items-center gap-3 absolute -top-5 -right-4 bg-white px-4 py-3 rounded-2xl shadow-xl border border-stone-100">
                  <div className="flex -space-x-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900">4.9 / 5 от родителей</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 2: О ДЕТСКОМ САДЕ */}
      {currentPage === 'about' && (
      <section id="about" className="py-20 bg-white border-y border-stone-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">{t('О детском саде')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mt-2">
              {t('Бережное развитие без давления и спешки')}
            </h2>
            <p className="text-slate-600 mt-3 text-base leading-relaxed">
              {t('Мы объединили классическую педагогику, элементы Монтессори-среды, ежедневный английский и заботу о здоровье каждого малыша.')}
            </p>
          </div>

          {/* 4 Pillars */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: HeartHandshake,
                color: 'bg-amber-50 text-amber-600 border-amber-200/70',
                title: 'Мягкая адаптация',
                desc: 'Первые 2 недели вместе с родителями в удобном ритме без стресса для ребёнка.',
              },
              {
                icon: Utensils,
                color: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
                title: 'Собственная кухня',
                desc: '5-разовое питание из свежих продуктов. Индивидуальное меню при аллергии.',
              },
              {
                icon: GraduationCap,
                color: 'bg-sky-50 text-sky-600 border-sky-200/70',
                title: 'Сильная подготовка',
                desc: 'Английский, логопед, логика, робототехника LEGO и творчество уже в стоимости.',
              },
              {
                icon: ShieldCheck,
                color: 'bg-violet-50 text-violet-600 border-violet-200/70',
                title: 'Здоровье и комфорт',
                desc: 'Ежедневный фильтр медсестры, очистители воздуха Dyson и закрытая площадка.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-3xl bg-[#FDFBF7] border border-stone-200/70 hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-4 ${item.color}`}>
                  <item.icon className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">{t(item.title)}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{t(item.desc)}</p>
              </div>
            ))}
          </div>

          {/* Age Groups from live DB */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                  {t('Возрастные группы и стоимость')}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {t('Данные синхронизируются с базой сада в реальном времени — количество свободных мест всегда актуально')}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-60 rounded-3xl bg-stone-100 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(data?.groups || []).map((group) => {
                  const freeSpots = Math.max(0, group.capacity - (group.childrenCount || 0));
                  return (
                    <div
                      key={group.id}
                      className="rounded-3xl border border-stone-200 bg-white p-6 flex flex-col justify-between shadow-xs hover:shadow-xl transition-all"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <span
                            className="px-3 py-1 rounded-full text-xs font-extrabold text-white"
                            style={{ backgroundColor: group.color }}
                          >
                            {group.ageRange}
                          </span>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                            {t('Мест:')} {freeSpots} / {group.capacity}
                          </span>
                        </div>
                        <h4 className="font-display text-xl font-black text-slate-900">Группа «{group.name}»</h4>
                        <p className="text-xs text-slate-500 mt-1">{group.room}</p>
                        <p className="text-sm text-slate-600 mt-3 leading-relaxed">{group.description}</p>
                        {group.teacherName && (
                          <div className="mt-4 pt-3 border-t border-stone-100 text-xs text-slate-500">
                            Воспитатель: <span className="font-bold text-slate-700">{group.teacherName}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between">
                        <div>
                          <div className="text-[11px] text-slate-400 font-semibold uppercase">{t('В месяц')}</div>
                          <div className="font-display text-lg font-black text-slate-900 font-mono-num">
                            {formatCurrency(group.monthlyFee)}
                          </div>
                        </div>
                        <button
                          onClick={() => openEnrollWithGroup(group.name)}
                          className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
                        >
                          {t('Записаться')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Rhythm */}
          <div className="rounded-[32px] bg-[#FDFBF7] border border-stone-200/80 p-6 sm:p-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-black text-slate-900">{t('Распорядок дня')}</h3>
                <p className="text-xs text-slate-500">{t('Сбалансированное чередование игр, обучения, прогулок и отдыха')}</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {DAILY_SCHEDULE.map((slot) => (
                <div key={slot.time} className="bg-white p-4 rounded-2xl border border-stone-200/70">
                  <div className="text-xs font-bold text-amber-600 font-mono-num">{slot.time}</div>
                  <div className="font-display font-extrabold text-slate-900 mt-1">{t(slot.title)}</div>
                  <div className="text-xs text-slate-600 mt-1.5 leading-relaxed">{t(slot.desc)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 3: ГАЛЕРЕЯ */}
      {currentPage === 'gallery' && (
      <section id="gallery" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">{t('Галерея')}</span>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mt-2">
                {t('Атмосфера нашего детского сада')}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setGalleryCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    galleryCategory === cat
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white border border-stone-200 text-slate-600 hover:bg-stone-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGallery.map((item) => (
              <button
                key={item.id}
                onClick={() => setLightboxItem(item)}
                className="group text-left bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-xs hover:shadow-xl transition-all cursor-pointer"
              >
                <div className="relative aspect-[16/10] bg-stone-100 overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[11px] font-bold text-slate-800 shadow-xs">
                    {item.category}
                  </span>
                  <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="w-4 h-4" />
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{item.caption}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SECTION 4: СОТРУДНИКИ (ВОСПИТАТЕЛИ / ПЕДАГОГИ) */}
      {currentPage === 'team' && (
      <section id="staff" className="py-20 bg-white border-y border-stone-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">{t('Сотрудники')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mt-2">
            {t('Воспитатели и педагоги')}
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              {t('Люди с профильным педагогическим образованием, горящими глазами и искренней любовью к детям.')}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.staff || []).map((person) => (
              <div
                key={person.id}
                className="rounded-3xl bg-[#FDFBF7] border border-stone-200/80 p-6 flex flex-col justify-between hover:shadow-lg transition-all"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <img
                      src={person.photoUrl || '/illustrations/staff-1.svg'}
                      alt={person.fullName}
                      className="w-20 h-20 rounded-2xl object-cover border border-stone-200 shrink-0 bg-white"
                    />
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                        {t('Стаж')} {person.experienceYears} {t('лет')}
                      </span>
                      <h3 className="font-display text-lg font-black text-slate-900 mt-1.5 leading-snug">
                        {person.fullName}
                      </h3>
                      <p className="text-xs font-bold text-emerald-700 mt-0.5">{person.role}</p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 mt-4 leading-relaxed">{person.bio}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-200/70 space-y-1 text-xs text-slate-500">
                  <div>
                    <span className="font-semibold text-slate-700">{t('Образование:')}</span> {person.education || 'Высшее педагогическое'}
                  </div>
                  {person.groupName && (
                    <div>
                      <span className="font-semibold text-slate-700">{t('Группа:')}</span> «{person.groupName}»
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SECTION 5: КОНТАКТНАЯ ИНФОРМАЦИЯ И ФОРМА ЗАПИСИ */}
      {currentPage === 'contacts' && (
      <section id="contacts" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">{t('Контакты')}</span>
                <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mt-2">
                  {t('Приходите к нам на знакомство')}
                </h2>
                <p className="text-slate-600 mt-3 text-sm leading-relaxed">
                  {t('Мы с радостью проведём индивидуальную экскурсию по группам, познакомим с воспитателями и ответим на все вопросы.')}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-stone-200/80">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">{t('Адрес')}</div>
                    <div className="font-bold text-slate-900 text-sm">г. Москва, ул. Солнечная, д. 14 (м. Ботанический сад)</div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-stone-200/80">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">{t('Телефон и мессенджеры')}</div>
                    <div className="font-bold text-slate-900 text-sm font-mono-num">+7 (495) 987-65-43</div>
                    <div className="text-xs text-slate-500 mt-0.5">Telegram: @SunnyIslandKinderBot</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
                    <Clock className="w-5 h-5 text-sky-600 mb-2" />
                    <div className="text-xs font-bold text-slate-400 uppercase">{t('Режим работы')}</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">Пн–Пт 07:30–20:00</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
                    <Mail className="w-5 h-5 text-violet-600 mb-2" />
                    <div className="text-xs font-bold text-slate-400 uppercase">{t('Почта')}</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5 truncate">hello@sunnyisland.ru</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Application Form */}
            <div className="lg:col-span-7 bg-white rounded-[32px] border border-stone-200/90 p-6 sm:p-8 shadow-xl shadow-stone-200/40">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-display text-2xl font-black text-slate-900">{t('Запись на экскурсию')}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Заявка сразу попадёт в Панель администратора и уведомит дежурного в Telegram
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
              </div>

              {submittedSuccess && !enrollOpen ? (
                <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                  <div className="flex items-center gap-2 font-extrabold text-lg">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    Заявка успешно принята!
                  </div>
                  <p className="text-sm text-emerald-800">
                    Вы можете прямо сейчас открыть <Link to="/admin" className="underline font-bold">Панель администратора</Link>, чтобы увидеть вашу заявку и уведомление в Telegram-боте.
                  </p>
                  <button
                    onClick={() => setSubmittedSuccess(false)}
                    className="mt-2 text-xs font-bold text-emerald-700 underline cursor-pointer"
                  >
                    Отправить ещё одну заявку
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">{t('Ваше имя *')}</label>
                    <input
                      required
                      value={form.parentName}
                      onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                      placeholder="Например, Анна Петрова"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FDFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">{t('Телефон *')}</label>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+7 (999) 123-45-67"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FDFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">{t('Имя ребёнка *')}</label>
                    <input
                      required
                      value={form.childName}
                      onChange={(e) => setForm({ ...form, childName: e.target.value })}
                      placeholder="Например, Марк"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FDFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">{t('Возраст ребёнка *')}</label>
                    <input
                      required
                      value={form.childAge}
                      onChange={(e) => setForm({ ...form, childAge: e.target.value })}
                      placeholder="Например, 3 года"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FDFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">{t('Желаемая группа')}</label>
                    <select
                      value={form.preferredGroup}
                      onChange={(e) => setForm({ ...form, preferredGroup: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FDFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                    >
                      <option value="">Помогите подобрать по возрасту</option>
                      {(data?.groups || []).map((g) => (
                        <option key={g.id} value={g.name}>
                          {g.name} ({g.ageRange}) — {formatCurrency(g.monthlyFee)}/мес
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">{t('Комментарий или вопросы')}</label>
                    <textarea
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Удобное время для визита, особенности питания..."
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FDFBF7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {submitting ? 'Отправляем заявку...' : 'Записаться на экскурсию'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <Sun className="w-5 h-5 text-amber-400" />
            <span className="font-display font-bold text-white text-sm">Солнечный Остров</span>
            <span className="text-slate-500">· © 2026 Частный детский сад</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/about" className="hover:text-white">{t('О детском саде')}</Link>
            <Link to="/gallery" className="hover:text-white">{t('Галерея')}</Link>
            <Link to="/team" className="hover:text-white">{t('Сотрудники')}</Link>
            <Link to="/admin" className="text-amber-400 hover:text-amber-300 font-bold">
              Панель администратора →
            </Link>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal for Gallery */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-stone-100">
              <img src={lightboxItem.imageUrl} alt={lightboxItem.title} className="w-full max-h-[65vh] object-contain" />
              <button
                onClick={() => setLightboxItem(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md hover:bg-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <span className="text-xs font-bold text-amber-600 uppercase">{lightboxItem.category}</span>
              <h3 className="font-display text-xl font-black text-slate-900 mt-1">{lightboxItem.title}</h3>
              <p className="text-sm text-slate-600 mt-1.5">{lightboxItem.caption}</p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Enrollment Modal */}
      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title="Запись на экскурсию"
        subtitle="Оставьте контакты — мы подберём группу и покажем детский сад"
      >
        {submittedSuccess ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="font-display text-xl font-black text-slate-900">Заявка отправлена!</h4>
            <p className="text-sm text-slate-600">
              Мы сохранили её в системе управления садом и отправили уведомление в Telegram.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setEnrollOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
              >
                Закрыть
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleLeadSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Ваше имя *</label>
                <input
                  required
                  value={form.parentName}
                  onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  placeholder="Ирина Соколова"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Телефон *</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  placeholder="+7 (999) 000-00-00"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Имя ребёнка *</label>
                <input
                  required
                  value={form.childName}
                  onChange={(e) => setForm({ ...form, childName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  placeholder="Алиса"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Возраст *</label>
                <input
                  required
                  value={form.childAge}
                  onChange={(e) => setForm({ ...form, childAge: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  placeholder="3 года"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Группа</label>
              <select
                value={form.preferredGroup}
                onChange={(e) => setForm({ ...form, preferredGroup: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
              >
                <option value="">Подобрать по возрасту</option>
                {(data?.groups || []).map((g) => (
                  <option key={g.id} value={g.name}>
                    {g.name} ({g.ageRange})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Пожелания</label>
              <textarea
                rows={2}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                placeholder="Когда вам удобно прийти?"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm cursor-pointer"
            >
              {submitting ? 'Отправляем...' : 'Отправить заявку'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
