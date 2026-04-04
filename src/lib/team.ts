import { supabase } from '@/lib/supabase';

export interface TeamMember {
  id: string;
  owner_id: string;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

export async function getTeamMembers(userId: string): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Erro ao carregar equipe:', error);
    return [];
  }
  return data || [];
}

export async function getMaxSlots(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('profiles')
    .select('max_slots')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return 1;
  return data.max_slots ?? 1;
}

export async function addTeamMember(
  userId: string,
  member: { name: string; role?: string; email?: string; phone?: string }
): Promise<TeamMember | null> {
  const { data, error } = await supabase
    .from('team_members')
    .insert({
      owner_id: userId,
      name: member.name,
      role: member.role || 'membro',
      email: member.email || null,
      phone: member.phone || null,
    })
    .select()
    .single();

  if (error) {
    console.error('Erro ao adicionar membro:', error);
    throw error;
  }
  return data;
}

export async function removeTeamMember(memberId: string): Promise<void> {
  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('id', memberId);

  if (error) {
    console.error('Erro ao remover membro:', error);
    throw error;
  }
}
