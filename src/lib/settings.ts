import { supabase } from '@/lib/supabase';

export interface ProfessionalSettings {
  businessName: string;
  whatsappNumber: string;
  workDays: number[];
  workStartTime: string;
  workEndTime: string;
  branchType: string;
  services: string[];
  customBranchData: Record<string, any> | null;
  username: string | null;
  plan: string;
}

const DEFAULT_SETTINGS: ProfessionalSettings = {
  businessName: '',
  whatsappNumber: '',
  workDays: [1, 2, 3, 4, 5],
  workStartTime: '08:00',
  workEndTime: '18:00',
  branchType: 'beleza',
  services: [],
  customBranchData: null,
  username: null,
  plan: 'bronze',
};

export async function getSettings(userId: string): Promise<ProfessionalSettings> {
  // Load from profissionais table
  const { data, error } = await supabase
    .from('profissionais')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Erro ao carregar configurações (profissionais):', error);
  }

  if (!data) return DEFAULT_SETTINGS;

  // Parse servicos – could be jsonb array or text
  let services: string[] = [];
  if (Array.isArray(data.servicos)) {
    services = data.servicos;
  } else if (typeof data.servicos === 'string') {
    try { services = JSON.parse(data.servicos); } catch { services = []; }
  }

  return {
    businessName: data.nome_negocio || '',
    whatsappNumber: data.whatsapp || '',
    workDays: data.work_days || [1, 2, 3, 4, 5],
    workStartTime: data.horario_inicio || '08:00',
    workEndTime: data.horario_fim || '18:00',
    branchType: data.ramo || 'beleza',
    services,
    customBranchData: null,
    username: data.slug || null,
    plan: data.plano || 'gratuito',
  };
}

export async function saveSettings(userId: string, settings: Partial<ProfessionalSettings>) {
  const updates: Record<string, any> = { user_id: userId };

  if (settings.businessName !== undefined) updates.nome_negocio = settings.businessName;
  if (settings.whatsappNumber !== undefined) updates.whatsapp = settings.whatsappNumber;
  if (settings.workStartTime !== undefined) updates.horario_inicio = settings.workStartTime;
  if (settings.workEndTime !== undefined) updates.horario_fim = settings.workEndTime;
  if (settings.branchType !== undefined) updates.ramo = settings.branchType;
  if (settings.services !== undefined) updates.servicos = settings.services;
  if (settings.username !== undefined) updates.slug = settings.username;

  // Try update first, then insert if no row exists
  const { data: existing } = await supabase
    .from('profissionais')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  let error;
  if (existing) {
    const { user_id, ...updateFields } = updates;
    ({ error } = await supabase
      .from('profissionais')
      .update(updateFields)
      .eq('user_id', userId));
  } else {
    ({ error } = await supabase
      .from('profissionais')
      .insert(updates));
  }

  if (error) {
    console.error('Erro ao salvar configurações (profissionais):', error);
    throw error;
  }
}
