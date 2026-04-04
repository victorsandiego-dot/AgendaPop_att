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

export async function createTeamMember(
  email: string,
  password: string,
  ownerId: string
): Promise<{ success: boolean; member?: any; error?: string }> {
  // Save current session before signUp (which may auto-login the new user)
  const { data: { session: ownerSession } } = await supabase.auth.getSession();
  if (!ownerSession) return { success: false, error: 'Não autenticado' };

  // Check slots
  const { count } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', ownerId);

  const profile = await getOwnerProfile(ownerId);
  if (profile && (count ?? 0) >= profile.max_slots) {
    return { success: false, error: 'Limite de slots atingido. Faça upgrade do seu plano.' };
  }

  // Create auth user via signUp with metadata
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role: 'member', owner_id: ownerId },
    },
  });

  // Immediately restore the owner's session so the owner stays logged in
  await supabase.auth.setSession({
    access_token: ownerSession.access_token,
    refresh_token: ownerSession.refresh_token,
  });

  if (signUpError) {
    const msg = signUpError.message.includes('already been registered')
      ? 'Este e-mail já está cadastrado.'
      : signUpError.message;
    return { success: false, error: msg };
  }

  const newUserId = signUpData.user?.id;
  if (!newUserId) {
    return { success: false, error: 'Erro ao criar conta do profissional.' };
  }

  // Upsert profile with owner_id and role
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert(
      { user_id: newUserId, owner_id: ownerId, role: 'member' },
      { onConflict: 'user_id' }
    );

  if (profileError) {
    console.error('Erro ao salvar perfil do membro:', profileError);
    return { success: false, error: 'Conta criada, mas houve erro ao vincular à equipe.' };
  }

  return { success: true, member: { id: newUserId, email, role: 'member' } };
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
