import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

interface Auth { user: User | null; loading: boolean; signIn: (e: string, p: string) => Promise<string | null>; signUp: (e: string, p: string) => Promise<string | null>; signOut: () => Promise<void>; reset: (e: string) => Promise<string | null>; }
// URL de retorno após confirmar o e-mail / redefinir a senha.
// No GitHub Pages o app vive em /planejamentos/, então usar só
// window.location.origin perderia esse caminho e o Supabase rejeitaria
// o cadastro com "Invalid path specified in the request URL".
// window.location.pathname já traz o caminho correto, com ou sem
// "index.html", e funciona também em localhost.
const redirectUrl = () => {
  const path = window.location.pathname.replace(/index\.html$/, '');
  return `${window.location.origin}${path}`;
};

const Ctx = createContext<Auth | null>(null);
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('useAuth fora do AuthProvider'); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null); const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); }).catch(() => setLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  const v: Auth = {
    user: session?.user ?? null, loading,
    signIn: async (email, password) => (await supabase.auth.signInWithPassword({ email, password })).error?.message ?? null,
    signUp: async (email, password) => { const r = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectUrl() } }); return r.error ? r.error.message : (r.data.session ? null : 'CONFIRM'); },
    signOut: async () => { await supabase.auth.signOut(); },
    reset: async email => (await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() })).error?.message ?? null
  };
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
