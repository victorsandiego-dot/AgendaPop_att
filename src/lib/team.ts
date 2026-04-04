import { supabase } from '@/lib/supabase';

export interface TeamMember {
  id: string;
  user_id: string;
  owner_id: string | null;
  role: string;
  business_name: string;
  created_at: string;
  email?: string;
}

export async function getTeamMembers(ownerId: string): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, user_id, owner_id, role, business_name, created_at')
    .eq('owner_id', ownerId)
    .eq('role', 'member')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Erro ao carregar equipe:', error);
    return [];
  }
  return data || [];
}

export async function getOwnerProfile(userId: string): Promise<{ role: string; max_slots: number } | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role, max_slots')
    .eq('user_id', userId)
    .single();

  if (error) {
    console.error('Erro ao buscar perfil:', error);
    return null;
  }
  return data;
}

export async function createTeamMember(email: string, password: string): Promise<{ success: boolean; member?: any; error?: string }> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { success: false, error: 'Não autenticado' };

  const { data, error } = await supabase.functions.invoke('create-team-member', {
    body: { email, password },
  });

  if (error) {
    return { success: false, error: error.message || 'Erro ao criar membro' };
  }

  if (data?.error) {
    return { success: false, error: data.error };
  }

  return { success: true, member: data.member };
}

export async function removeTeamMember(memberUserId: string): Promise<void> {
  // Delete the profile (auth user remains but without team association)
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('user_id', memberUserId)
    .eq('role', 'member');

  if (error) {
    console.error('Erro ao remover membro:', error);
    throw error;
  }
}
