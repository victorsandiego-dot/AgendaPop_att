import { supabase } from '@/lib/supabase';

export interface ProfessionalSettings {
  businessName: string;
  whatsappNumber: string;
  workDays: number[];
  workStartTime: string;
  workEndTime: string;
  branchType: string;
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
  customBranchData: null,
  username: null,
  plan: 'bronze',
};

export async function getSettings(userId: string): Promise<ProfessionalSettings> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) return DEFAULT_SETTINGS;

  return {
    businessName: data.business_name || '',
    whatsappNumber: data.whatsapp_number || '',
    workDays: data.work_days || [1, 2, 3, 4, 5],
    workStartTime: data.work_start_time || '08:00',
    workEndTime: data.work_end_time || '18:00',
    branchType: data.branch_type || 'beleza',
    customBranchData: data.custom_branch_data as Record<string, any> | null,
    username: data.username || null,
    plan: data.plan || 'bronze',
  };
}

export async function saveSettings(userId: string, settings: Partial<ProfessionalSettings>) {
  const updates: Record<string, any> = {};
  if (settings.businessName !== undefined) updates.business_name = settings.businessName;
  if (settings.whatsappNumber !== undefined) updates.whatsapp_number = settings.whatsappNumber;
  if (settings.workDays !== undefined) updates.work_days = settings.workDays;
  if (settings.workStartTime !== undefined) updates.work_start_time = settings.workStartTime;
  if (settings.workEndTime !== undefined) updates.work_end_time = settings.workEndTime;
  if (settings.branchType !== undefined) updates.branch_type = settings.branchType;
  if (settings.customBranchData !== undefined) updates.custom_branch_data = settings.customBranchData;
  if (settings.username !== undefined) updates.username = settings.username;
  if (settings.plan !== undefined) updates.plan = settings.plan;

  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('user_id', userId);

  if (error) console.error('Error saving settings:', error);
}
