import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAppSettings } from '@/context/AppSettings';

export function SettingsControls() {
  const { language, setLanguage, theme, toggleTheme } = useAppSettings();

  return (
    <div className="flex items-center gap-2">
      <label className="sr-only" htmlFor="site-language">Language</label>
      <select
        id="site-language"
        value={language}
        onChange={(event) => setLanguage(event.target.value as 'ru' | 'en' | 'uz')}
        className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700"
        aria-label="Language"
      >
        <option value="ru">Русский</option>
        <option value="en">English</option>
        <option value="uz">O‘zbekcha</option>
      </select>
      <button
        type="button"
        onClick={toggleTheme}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
        aria-label={theme === 'light' ? 'Enable dark theme' : 'Enable light theme'}
        title={theme === 'light' ? 'Dark theme' : 'Light theme'}
      >
        {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </button>
    </div>
  );
}
