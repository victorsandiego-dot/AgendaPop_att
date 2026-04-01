import { supabase } from '@/lib/supabase';

export interface DaySchedule {
  open: boolean;
  start: string;
  end: string;
}

export type WeekSchedule = Record<string, DaySchedule>;

export const DEFAULT_WEEK_SCHEDULE: WeekSchedule = {
  '0': { open: false, start: '08:00', end: '18:00' }, // Dom
  '1': { open: true, start: '08:00', end: '18:00' },  // Seg
  '2': { open: true, start: '08:00', end: '18:00' },  // Ter
  '3': { open: true, start: '08:00', end: '18:00' },  // Qua
  '4': { open: true, start: '08:00', end: '18:00' },  // Qui
  '5': { open: true, start: '08:00', end: '18:00' },  // Sex
  '6': { open: false, start: '08:00', end: '18:00' }, // Sáb
};

export interface ProfessionalSettings {
  businessName: string;
  whatsappNumber: string;
  workDays: number[];
  workStartTime: string;
  workEndTime: string;
  weekSchedule: WeekSchedule;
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
  weekSchedule: DEFAULT_WEEK_SCHEDULE,
  branchType: 'beleza',
  services: [],
  customBranchData: null,
  username: null,
  plan: 'bronze',
};

export async function getSettings(userId: string): Promise<ProfessionalSettings> {
  const { data, error } = await supabase
    .from('profissionais')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Erro ao carregar configurações (profissionais):', error);
  }

  if (!data) return DEFAULT_SETTINGS;

  let services: string[] = [];
  if (Array.isArray(data.servicos)) {
    services = data.servicos;
  } else if (typeof data.servicos === 'string') {
    try { services = JSON.parse(data.servicos); } catch { services = []; }
  }

  // Parse weekSchedule from JSONB column or derive from legacy fields
  let weekSchedule: WeekSchedule = { ...DEFAULT_WEEK_SCHEDULE };
  if (data.horarios_semana && typeof data.horarios_semana === 'object') {
    weekSchedule = data.horarios_semana as WeekSchedule;
  } else {
    // Legacy migration: build from work_days + horario_inicio/horario_fim if they exist
    const legacyDays: number[] = data.work_days || [1, 2, 3, 4, 5];
    const legacyStart = data.horario_inicio || '08:00';
    const legacyEnd = data.horario_fim || '18:00';
    for (let d = 0; d <= 6; d++) {
      weekSchedule[String(d)] = {
        open: legacyDays.includes(d),
        start: legacyStart,
        end: legacyEnd,
      };
    }
  }

  // Derive workDays from weekSchedule for backward compat
  const workDays = Object.entries(weekSchedule)
    .filter(([, v]) => v.open)
    .map(([k]) => Number(k))
    .sort();

  return {
    businessName: data.nome_negocio || '',
    whatsappNumber: data.whatsapp || '',
    workDays,
    workStartTime: weekSchedule['1']?.start || '08:00',
    workEndTime: weekSchedule['1']?.end || '18:00',
    weekSchedule,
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
  if (settings.branchType !== undefined) updates.ramo = settings.branchType;
  if (settings.services !== undefined) updates.servicos = settings.services;
  if (settings.username !== undefined) updates.slug = settings.username;

  // Save per-day schedule as JSONB
  if (settings.weekSchedule !== undefined) {
    updates.horarios_semana = settings.weekSchedule;
    // Also update legacy work_days for backward compat
    updates.work_days = Object.entries(settings.weekSchedule)
      .filter(([, v]) => v.open)
      .map(([k]) => Number(k))
      .sort();
  }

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
