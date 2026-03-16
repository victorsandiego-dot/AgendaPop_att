import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { User, Session } from '@supabase/supabase-js';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function ensureProfile(userId: string) {
  try {
    const { data: existing } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    const now = new Date().toISOString();
    const defaults = {
      user_id: userId,
      business_name: 'Nome padrão',
      whatsapp_number: '',
      branch_type: 'padrão',
      custom_branch_data: {},
      work_days: [1, 2, 3, 4, 5],
      work_start_time: '08:00',
      work_end_time: '18:00',
      plan: 'basic',
      username: '',
      created_at: now,
      updated_at: now,
    };

    if (!existing) {
      const { error } = await supabase.from('profiles').insert(defaults);
      if (error) {
        console.error('Erro ao criar perfil:', error);
        toast.error('Falha ao criar perfil do usuário.');
      } else {
        toast.success('Perfil criado com sucesso!');
      }
    } else {
      const updates: Record<string, any> = { updated_at: now };
      if (!existing.business_name) updates.business_name = defaults.business_name;
      if (!existing.whatsapp_number && existing.whatsapp_number !== '') updates.whatsapp_number = defaults.whatsapp_number;
      if (!existing.branch_type) updates.branch_type = defaults.branch_type;
      if (!existing.custom_branch_data || Object.keys(existing.custom_branch_data).length === 0) updates.custom_branch_data = defaults.custom_branch_data;
      if (!existing.work_days || !Array.isArray(existing.work_days) || existing.work_days.length === 0) updates.work_days = defaults.work_days;
      if (!existing.work_start_time) updates.work_start_time = defaults.work_start_time;
      if (!existing.work_end_time) updates.work_end_time = defaults.work_end_time;
      if (!existing.plan) updates.plan = defaults.plan;
      if (!existing.username && existing.username !== '') updates.username = defaults.username;

      if (Object.keys(updates).length > 1) {
        const { error } = await supabase.from('profiles').update(updates).eq('user_id', userId);
        if (error) {
          console.error('Erro ao atualizar perfil:', error);
          toast.error('Falha ao atualizar perfil.');
        } else {
          toast.success('Perfil atualizado com sucesso!');
        }
      }
    }
  } catch (err) {
    console.error('Erro no ensureProfile:', err);
    toast.error('Erro ao sincronizar perfil.');
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      if (session?.user) {
        setTimeout(() => ensureProfile(session.user.id), 0);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      if (session?.user) {
        ensureProfile(session.user.id);
      }
    }).catch(() => {
      setLoading(false);
    });

    const timeout = setTimeout(() => setLoading(false), 3000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const signUp = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      return { error };
    } catch (error) {
      console.error('Erro no cadastro:', error);
      return { error: { message: 'Não foi possível criar a conta. Verifique a conexão e tente novamente.' } };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error };
    } catch (error) {
      console.error('Erro no login:', error);
      return { error: { message: 'Não foi possível entrar agora. Verifique a conexão e tente novamente.' } };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
