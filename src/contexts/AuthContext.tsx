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
    const defaults = {
      user_id: userId,
      business_name: 'Nome padrão',
      whatsapp_number: '',
      branch_type: 'padrão',
      custom_branch_data: {},
      work_days: [1, 2, 3, 4, 5],
      work_start_time: '08:00',
      work_end_time: '18:00',
      plan: 'gratuito',
    };

    // Use upsert — if trigger already created the profile, this just fills missing defaults
    const { error } = await supabase
      .from('profiles')
      .upsert(defaults, { onConflict: 'user_id', ignoreDuplicates: false })
      .select()
      .single();

    if (error) {
      // If it's a duplicate/conflict that somehow wasn't handled, ignore it
      if (error.code === '23505') {
        console.log('Perfil já existe, ignorando.');
        return;
      }
      console.error('Erro ao sincronizar perfil:', error);
    }
  } catch (err) {
    console.error('Erro no ensureProfile:', err);
    // Don't block the user — profile sync is best-effort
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
