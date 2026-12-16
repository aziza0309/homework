import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type AppLanguage = 'ru' | 'en' | 'uz';
export type AppTheme = 'light' | 'dark';

const translations: Record<string, Record<AppLanguage, string>> = {
  'Главная': { ru: 'Главная', en: 'Home', uz: 'Bosh sahifa' },
  'Галерея': { ru: 'Галерея', en: 'Gallery', uz: 'Galereya' },
  'Сотрудники': { ru: 'Сотрудники', en: 'Our team', uz: 'Jamoamiz' },
  'Контакты': { ru: 'Контакты', en: 'Contact', uz: 'Aloqa' },
  'Панель админа': { ru: 'Панель админа', en: 'Admin panel', uz: 'Admin paneli' },
  'Публичный лендинг': { ru: 'Публичный лендинг', en: 'Public website', uz: 'Ommaviy sayt' },
  'Обзор': { ru: 'Обзор', en: 'Overview', uz: 'Umumiy ko‘rinish' },
  'Дети и процесс': { ru: 'Дети и процесс', en: 'Children & learning', uz: 'Bolalar va ta’lim' },
  'Финансы': { ru: 'Финансы', en: 'Finance', uz: 'Moliya' },
  'Ресурсы и бот': { ru: 'Ресурсы и бот', en: 'Resources & bot', uz: 'Resurslar va bot' },
  'Статистика': { ru: 'Статистика', en: 'Analytics', uz: 'Tahlil' },
  'Дети': { ru: 'Дети', en: 'Children', uz: 'Bolalar' },
  'Группы': { ru: 'Группы', en: 'Groups', uz: 'Guruhlar' },
  'Посещаемость': { ru: 'Посещаемость', en: 'Attendance', uz: 'Davomat' },
  'Занятия / активности': { ru: 'Занятия / активности', en: 'Activities', uz: 'Mashg‘ulotlar' },
  'Платежи': { ru: 'Платежи', en: 'Payments', uz: 'To‘lovlar' },
  'Должники': { ru: 'Должники', en: 'Debtors', uz: 'Qarzdorlar' },
  'Касса': { ru: 'Касса', en: 'Cashbox', uz: 'Kassa' },
  'Расходы': { ru: 'Расходы', en: 'Expenses', uz: 'Xarajatlar' },
  'Инвентарь': { ru: 'Инвентарь', en: 'Inventory', uz: 'Inventar' },
  'Telegram-бот': { ru: 'Telegram-бот', en: 'Telegram bot', uz: 'Telegram-bot' },
  'Главная панель': { ru: 'Главная панель', en: 'Dashboard', uz: 'Boshqaruv paneli' },
  'Статистика и аналитика': { ru: 'Статистика и аналитика', en: 'Statistics & analytics', uz: 'Statistika va tahlil' },
  'Воспитанники': { ru: 'Воспитанники', en: 'Children', uz: 'Tarbiyalanuvchilar' },
  'Возрастные группы': { ru: 'Возрастные группы', en: 'Age groups', uz: 'Yosh guruhlari' },
  'Журнал посещаемости': { ru: 'Журнал посещаемости', en: 'Attendance log', uz: 'Davomat jurnali' },
  'Занятия и активности': { ru: 'Занятия и активности', en: 'Activities', uz: 'Mashg‘ulotlar' },
  'Пятидневное меню': { ru: 'Пятидневное меню', en: 'Weekly menu', uz: 'Haftalik menyu' },
  'Учёт платежей': { ru: 'Учёт платежей', en: 'Payments', uz: 'To‘lovlar hisobi' },
  'Дебиторская задолженность': { ru: 'Дебиторская задолженность', en: 'Outstanding balances', uz: 'Qarzdorlik' },
  'Касса и счета': { ru: 'Касса и счета', en: 'Cashbox & accounts', uz: 'Kassa va hisoblar' },
  'Расходы детского сада': { ru: 'Расходы детского сада', en: 'Kindergarten expenses', uz: 'Bog‘cha xarajatlari' },
  'Сотрудники и педагоги': { ru: 'Сотрудники и педагоги', en: 'Staff & teachers', uz: 'Xodimlar va tarbiyachilar' },
  'Инвентарь и имущество': { ru: 'Инвентарь и имущество', en: 'Inventory & assets', uz: 'Inventar va mulk' },
  'Telegram-бот и уведомления': { ru: 'Telegram-бот и уведомления', en: 'Telegram bot & alerts', uz: 'Telegram-bot va bildirishnomalar' },
  'Администратор': { ru: 'Администратор', en: 'Administrator', uz: 'Administrator' },
  'Полный доступ': { ru: 'Полный доступ', en: 'Full access', uz: 'To‘liq kirish' },
  'На сайт': { ru: 'На сайт', en: 'Website', uz: 'Saytga' },
  'Панель администратора': { ru: 'Панель администратора', en: 'Admin panel', uz: 'Admin paneli' },
  'Частный детский сад': { ru: 'Частный детский сад', en: 'Private kindergarten', uz: 'Xususiy bolalar bog‘chasi' },
  'Записаться': { ru: 'Записаться', en: 'Enrol now', uz: 'Yozilish' },
  'Записаться на экскурсию': { ru: 'Записаться на экскурсию', en: 'Book a tour', uz: 'Sayohatga yozilish' },
  'Лицензированный частный сад · Набор на 2026/27 год открыт': { ru: 'Лицензированный частный сад · Набор на 2026/27 год открыт', en: 'Licensed kindergarten · Enrolment for 2026/27 is open', uz: 'Litsenziyali bog‘cha · 2026/27-yil uchun qabul ochiq' },
  'Пространство счастливого детства от': { ru: 'Пространство счастливого детства от', en: 'A happy childhood starts here, for ages', uz: 'Baxtli bolalik maskani, yosh oralig‘i' },
  '1,5 до 7 лет': { ru: '1,5 до 7 лет', en: '1.5 to 7', uz: '1,5 dan 7 gacha' },
  'Камерные группы до 15 детей, билингвальная среда, Монтессори-подход, собственная кухня и заботливые педагоги. Место, куда ребёнок бежит с улыбкой каждое утро.': { ru: 'Камерные группы до 15 детей, билингвальная среда, Монтессори-подход, собственная кухня и заботливые педагоги. Место, куда ребёнок бежит с улыбкой каждое утро.', en: 'Small groups of up to 15, a bilingual environment, Montessori-inspired learning, our own kitchen and caring teachers — a place children love coming to every morning.', uz: '15 nafargacha bo‘lgan kichik guruhlar, ikki tilli muhit, Montessori yondashuvi, o‘z oshxonamiz va mehribon pedagoglar — bolalar har kuni quvonch bilan keladigan maskan.' },
  'Узнать о программах': { ru: 'Узнать о программах', en: 'Explore our programs', uz: 'Dasturlar bilan tanishing' },
  'Счастливых детей в саду': { ru: 'Счастливых детей в саду', en: 'Happy children', uz: 'Baxtli bolalar' },
  'Возрастных группы': { ru: 'Возрастных группы', en: 'Age groups', uz: 'Yosh guruhlari' },
  'Питание со своей кухни': { ru: 'Питание со своей кухни', en: 'Fresh meals from our kitchen', uz: 'O‘z oshxonamizdan taomlar' },
  'О детском саде': { ru: 'О детском саде', en: 'About us', uz: 'Bog‘cha haqida' },
  'Мы объединили классическую педагогику, элементы Монтессори-среды, ежедневный английский и заботу о здоровье каждого малыша.': { ru: 'Мы объединили классическую педагогику, элементы Монтессори-среды, ежедневный английский и заботу о здоровье каждого малыша.', en: 'We combine proven teaching methods, Montessori-inspired learning, daily English and attentive care for every child.', uz: 'Biz an’anaviy pedagogika, Montessori muhiti, har kungi ingliz tili va har bir bolaning salomatligi uchun g‘amxo‘rlikni birlashtiramiz.' },
  'Мягкая адаптация': { ru: 'Мягкая адаптация', en: 'A gentle transition', uz: 'Yumshoq moslashuv' },
  'Первые 2 недели вместе с родителями в удобном ритме без стресса для ребёнка.': { ru: 'Первые 2 недели вместе с родителями в удобном ритме без стресса для ребёнка.', en: 'The first two weeks are spent with parents, at a comfortable pace and without stress.', uz: 'Dastlabki ikki hafta ota-onalar bilan, bolaga qulay sur’atda va stresssiz o‘tadi.' },
  'Собственная кухня': { ru: 'Собственная кухня', en: 'Our own kitchen', uz: 'O‘z oshxonamiz' },
  '5-разовое питание из свежих продуктов. Индивидуальное меню при аллергии.': { ru: '5-разовое питание из свежих продуктов. Индивидуальное меню при аллергии.', en: 'Five fresh meals a day, with individual menus for allergies.', uz: 'Har kuni besh mahal yangi taom. Allergiyasi bor bolalar uchun alohida menyu.' },
  'Сильная подготовка': { ru: 'Сильная подготовка', en: 'A strong foundation', uz: 'Mustahkam tayyorgarlik' },
  'Английский, логопед, логика, робототехника LEGO и творчество уже в стоимости.': { ru: 'Английский, логопед, логика, робототехника LEGO и творчество уже в стоимости.', en: 'English, speech therapy, logic, LEGO robotics and creative classes are included.', uz: 'Ingliz tili, logoped, mantiq, LEGO robototexnikasi va ijodiy mashg‘ulotlar narxga kiritilgan.' },
  'Здоровье и комфорт': { ru: 'Здоровье и комфорт', en: 'Health and comfort', uz: 'Salomatlik va qulaylik' },
  'Ежедневный фильтр медсестры, очистители воздуха Dyson и закрытая площадка.': { ru: 'Ежедневный фильтр медсестры, очистители воздуха Dyson и закрытая площадка.', en: 'Daily nurse check-ins, air purifiers and a secure outdoor play area.', uz: 'Hamshiraning kundalik nazorati, havo tozalagichlar va xavfsiz sayr maydoni.' },
  'Возрастные группы и стоимость': { ru: 'Возрастные группы и стоимость', en: 'Age groups and fees', uz: 'Yosh guruhlari va narxlar' },
  'Данные синхронизируются с базой сада в реальном времени — количество свободных мест всегда актуально': { ru: 'Данные синхронизируются с базой сада в реальном времени — количество свободных мест всегда актуально', en: 'Group details sync with our database, so available places are always up to date.', uz: 'Guruh ma’lumotlari bazamiz bilan sinxronlanadi, bo‘sh joylar soni doimo yangilanadi.' },
  'Мест:': { ru: 'Мест:', en: 'Places:', uz: 'Joylar:' },
  'В месяц': { ru: 'В месяц', en: 'Per month', uz: 'Oyiga' },
  'Распорядок дня': { ru: 'Распорядок дня', en: 'Daily schedule', uz: 'Kun tartibi' },
  'Сбалансированное чередование игр, обучения, прогулок и отдыха': { ru: 'Сбалансированное чередование игр, обучения, прогулок и отдыха', en: 'A balanced mix of play, learning, outdoor time and rest.', uz: 'O‘yin, ta’lim, sayr va dam olishning muvozanatli tartibi.' },
  'Утренний приём и зарядка': { ru: 'Утренний приём и зарядка', en: 'Morning welcome and exercise', uz: 'Ertalabki qabul va badantarbiya' },
  'Тёплая встреча, осмотр медсестры, мягкие игры и весёлая разминка': { ru: 'Тёплая встреча, осмотр медсестры, мягкие игры и весёлая разминка', en: 'A warm welcome, nurse check-in, gentle play and a fun warm-up.', uz: 'Samimiy kutib olish, hamshira ko‘rigi, sokin o‘yinlar va quvnoq badantarbiya.' },
  'Фермерский завтрак': { ru: 'Фермерский завтрак', en: 'Farm-fresh breakfast', uz: 'Tabiiy mahsulotlardan nonushta' },
  'Каши на топлёном молоке, сырники, свежие фрукты и какао': { ru: 'Каши на топлёном молоке, сырники, свежие фрукты и какао', en: 'Warm-milk porridge, cottage-cheese pancakes, fresh fruit and cocoa.', uz: 'Sutli bo‘tqa, tvorogli quymoq, yangi mevalar va kakao.' },
  'Развивающие занятия': { ru: 'Развивающие занятия', en: 'Learning activities', uz: 'Rivojlantiruvchi mashg‘ulotlar' },
  'Английский, Монтессори, логопед, творчество или робототехника': { ru: 'Английский, Монтессори, логопед, творчество или робототехника', en: 'English, Montessori, speech therapy, arts or robotics.', uz: 'Ingliz tili, Montessori, logoped, ijod yoki robototexnika.' },
  'Прогулка на эко-площадке': { ru: 'Прогулка на эко-площадке', en: 'Outdoor play', uz: 'Ochiq havoda sayr' },
  'Подвижные игры на закрытой охраняемой территории': { ru: 'Подвижные игры на закрытой охраняемой территории', en: 'Active games in our secure outdoor area.', uz: 'Xavfsiz hududimizda harakatli o‘yinlar.' },
  'Сытный обед и тихий час': { ru: 'Сытный обед и тихий час', en: 'Lunch and quiet time', uz: 'Tushlik va sokin dam' },
  'Домашний суп, горячее, сказка перед сном и крепкий дневной отдых': { ru: 'Домашний суп, горячее, сказка перед сном и крепкий дневной отдых', en: 'Homemade soup and a warm meal, a bedtime story and restful sleep.', uz: 'Uy sho‘rvasi va issiq taom, uyqu oldidan ertak va osoyishta dam.' },
  'Полдник, кружки и ужин': { ru: 'Полдник, кружки и ужин', en: 'Afternoon snack, clubs and dinner', uz: 'Ikkinchi tamaddi, to‘garaklar va kechki ovqat' },
  'Музыка, театр, настольные игры и прогулка до прихода родителей': { ru: 'Музыка, театр, настольные игры и прогулка до прихода родителей', en: 'Music, theatre, board games and play until parents arrive.', uz: 'Musiqa, teatr, stol o‘yinlari va ota-onalar kelguncha sayr.' },
  'Атмосфера нашего детского сада': { ru: 'Атмосфера нашего детского сада', en: 'Life at our kindergarten', uz: 'Bog‘chamiz muhiti' },
  'Наша команда': { ru: 'Наша команда', en: 'Our team', uz: 'Jamoamiz' },
  'Воспитатели и педагоги': { ru: 'Воспитатели и педагоги', en: 'Teachers and educators', uz: 'Tarbiyachilar va pedagoglar' },
  'Люди с профильным педагогическим образованием, горящими глазами и искренней любовью к детям.': { ru: 'Люди с профильным педагогическим образованием, горящими глазами и искренней любовью к детям.', en: 'Qualified educators with bright eyes and a genuine love for children.', uz: 'Pedagogik ma’lumotga, jo‘shqin qalbga va bolalarga samimiy mehrga ega mutaxassislar.' },
  'Стаж': { ru: 'Стаж', en: 'Experience', uz: 'Tajriba' },
  'лет': { ru: 'лет', en: 'years', uz: 'yil' },
  'Образование:': { ru: 'Образование:', en: 'Education:', uz: 'Ma’lumoti:' },
  'Группа:': { ru: 'Группа:', en: 'Group:', uz: 'Guruh:' },
  'Приходите к нам на знакомство': { ru: 'Приходите к нам на знакомство', en: 'Come meet us', uz: 'Biz bilan tanishing' },
  'Мы с радостью проведём индивидуальную экскурсию по группам, познакомим с воспитателями и ответим на все вопросы.': { ru: 'Мы с радостью проведём индивидуальную экскурсию по группам, познакомим с воспитателями и ответим на все вопросы.', en: 'We would be happy to show you around, introduce our teachers and answer your questions.', uz: 'Sizga bog‘chamizni ko‘rsatib, tarbiyachilar bilan tanishtiramiz va savollaringizga mamnuniyat bilan javob beramiz.' },
  'Адрес': { ru: 'Адрес', en: 'Address', uz: 'Manzil' },
  'Телефон и мессенджеры': { ru: 'Телефон и мессенджеры', en: 'Phone and messaging', uz: 'Telefon va messenjerlar' },
  'Режим работы': { ru: 'Режим работы', en: 'Opening hours', uz: 'Ish vaqti' },
  'Почта': { ru: 'Почта', en: 'Email', uz: 'Elektron pochta' },
  'Запись на экскурсию': { ru: 'Запись на экскурсию', en: 'Book a tour', uz: 'Ekskursiyaga yozilish' },
  'Ваше имя *': { ru: 'Ваше имя *', en: 'Your name *', uz: 'Ismingiz *' },
  'Телефон *': { ru: 'Телефон *', en: 'Phone *', uz: 'Telefon *' },
  'Имя ребёнка *': { ru: 'Имя ребёнка *', en: 'Child’s name *', uz: 'Bolaning ismi *' },
  'Возраст ребёнка *': { ru: 'Возраст ребёнка *', en: 'Child’s age *', uz: 'Bolaning yoshi *' },
  'Желаемая группа': { ru: 'Желаемая группа', en: 'Preferred group', uz: 'Tanlangan guruh' },
  'Комментарий или вопросы': { ru: 'Комментарий или вопросы', en: 'Comment or questions', uz: 'Izoh yoki savollar' },
  'Меню': { ru: 'Меню', en: 'Menu', uz: 'Menyu' },
  'Бережное развитие без давления и спешки': { ru: 'Бережное развитие без давления и спешки', en: 'Caring development at every child’s pace', uz: 'Har bir bolaning sur’atida mehrli rivojlanish' },
};

interface AppSettingsValue {
  language: AppLanguage;
  theme: AppTheme;
  setLanguage: (language: AppLanguage) => void;
  toggleTheme: () => void;
  t: (text: string) => string;
}

const AppSettingsContext = createContext<AppSettingsValue | null>(null);

export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = window.localStorage.getItem('sunny-island-language');
    return saved === 'en' || saved === 'uz' ? saved : 'ru';
  });
  const [theme, setTheme] = useState<AppTheme>(() =>
    window.localStorage.getItem('sunny-island-theme') === 'dark' ? 'dark' : 'light'
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('sunny-island-language', language);
    window.localStorage.setItem('sunny-island-theme', theme);
  }, [language, theme]);

  const value = useMemo<AppSettingsValue>(() => ({
    language,
    theme,
    setLanguage,
    toggleTheme: () => setTheme((current) => current === 'light' ? 'dark' : 'light'),
    t: (text) => translations[text]?.[language] ?? text,
  }), [language, theme]);

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings(): AppSettingsValue {
  const context = useContext(AppSettingsContext);
  if (!context) throw new Error('useAppSettings must be used within AppSettingsProvider');
  return context;
}
