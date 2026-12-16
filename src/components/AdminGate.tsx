import React, { useEffect, useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { api } from '@/lib/api';

type AuthStatus = 'checking' | 'signed-out' | 'signed-in' | 'error';

const isLocalDevelopment = ['localhost', '127.0.0.1'].includes(window.location.hostname);

export function AdminGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isLocalDevelopment ? 'signed-in' : 'checking');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLocalDevelopment) return;
    api.get<{ authenticated: boolean }>('/api/admin-session')
      .then((result) => setStatus(result.authenticated ? 'signed-in' : 'signed-out'))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'Не удалось проверить вход');
        setStatus('error');
      });
  }, []);

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/api/admin-session', { password });
      setPassword('');
      setStatus('signed-in');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось войти');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'signed-in') return <>{children}</>;

  return (
    <main className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-4">
      <form onSubmit={signIn} className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-8 shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
          <LockKeyhole className="h-6 w-6" />
        </div>
        <h1 className="text-center font-display text-2xl font-black text-slate-900">Вход в админ-панель</h1>
        <label htmlFor="admin-password" className="mb-1.5 mt-6 block text-sm font-bold text-slate-700">Пароль администратора</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm"
        />
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        <button
          type="submit"
          disabled={submitting || status === 'checking'}
          className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {status === 'checking' ? 'Проверяем вход…' : submitting ? 'Входим…' : 'Войти'}
        </button>
      </form>
    </main>
  );
}
