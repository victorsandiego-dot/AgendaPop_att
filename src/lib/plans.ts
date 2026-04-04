import { supabase } from '@/lib/supabase';

export type PlanType = 'gratuito' | 'prata' | 'ouro' | 'diamante' | 'platina';

export interface PlanConfig {
  id: PlanType;
  name: string;
  subtitle: string;
  price: string;
  priceValue: number;
  features: string[];
  maxAppointments: number; // -1 = ilimitado
  maxProfessionals: number; // -1 = ilimitado
  hasEmailNotifications: boolean;
  hasPrioritySupport: boolean;
  highlight?: boolean;
}

export const PLANS: PlanConfig[] = [
  {
    id: 'gratuito',
    name: 'Gratuito',
    subtitle: 'Básico',
    price: 'R$ 0',
    priceValue: 0,
    features: [
      '1 profissional',
      'Até 10 agendamentos por mês',
      'Acesso básico ao sistema',
    ],
    maxAppointments: 10,
    maxProfessionals: 1,
    hasEmailNotifications: false,
    hasPrioritySupport: false,
  },
  {
    id: 'prata',
    name: 'Prata',
    subtitle: 'Pro',
    price: 'R$ 29,90/mês',
    priceValue: 29.90,
    features: [
      '1 profissional',
      'Agendamentos ilimitados',
    ],
    maxAppointments: -1,
    maxProfessionals: 1,
    hasEmailNotifications: false,
    hasPrioritySupport: false,
    highlight: true,
  },
  {
    id: 'ouro',
    name: 'Ouro',
    subtitle: 'Equipe',
    price: 'R$ 79,90/mês',
    priceValue: 79.90,
    features: [
      'Até 3 profissionais',
      'Agendamentos ilimitados',
      'Notificações por email',
    ],
    maxAppointments: -1,
    maxProfessionals: 3,
    hasEmailNotifications: true,
    hasPrioritySupport: false,
  },
  {
    id: 'diamante',
    name: 'Diamante',
    subtitle: 'Premium',
    price: 'R$ 99,00/mês',
    priceValue: 99.00,
    features: [
      'Até 8 profissionais',
      'Tudo do plano Ouro',
      'Prioridade no suporte',
    ],
    maxAppointments: -1,
    maxProfessionals: 8,
    hasEmailNotifications: true,
    hasPrioritySupport: true,
  },
  {
    id: 'platina',
    name: 'Platina',
    subtitle: 'Ilimitado',
    price: 'R$ 149,00/mês',
    priceValue: 149.00,
    features: [
      'Profissionais ilimitados',
      'Todos os recursos liberados',
      'Suporte prioritário',
    ],
    maxAppointments: -1,
    maxProfessionals: -1,
    hasEmailNotifications: true,
    hasPrioritySupport: true,
  },
];

export function getPlanConfig(plan: PlanType | string): PlanConfig {
  return PLANS.find((p) => p.id === plan) || PLANS[0];
}

export function isFreePlan(plan: string): boolean {
  return plan === 'gratuito' || plan === 'bronze' || plan === 'basic';
}

export async function getMonthlyAppointmentCount(userId: string): Promise<number> {
  const month = new Date().toISOString().slice(0, 7);
  const startDate = `${month}-01`;
  const endDate = `${month}-31`;

  const { count, error } = await supabase
    .from('appointments')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('date', startDate)
    .lte('date', endDate);

  if (error) {
    console.error('Erro ao contar agendamentos:', error);
    return 0;
  }
  return count || 0;
}

export async function getProfessionalCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('professionals')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (error) {
    console.error('Erro ao contar profissionais:', error);
    return 0;
  }
  return count || 0;
}

export async function checkAppointmentLimit(userId: string, plan: string): Promise<{ allowed: boolean; current: number; limit: number; message: string }> {
  const config = getPlanConfig(plan);
  if (config.maxAppointments === -1) {
    return { allowed: true, current: 0, limit: -1, message: '' };
  }

  const current = await getMonthlyAppointmentCount(userId);
  const allowed = current < config.maxAppointments;

  return {
    allowed,
    current,
    limit: config.maxAppointments,
    message: allowed
      ? `${current}/${config.maxAppointments} agendamentos usados este mês`
      : 'Você atingiu o limite do plano gratuito. Faça upgrade e libere agendamentos ilimitados.',
  };
}

export async function checkProfessionalLimit(userId: string, plan: string): Promise<{ allowed: boolean; current: number; limit: number; message: string }> {
  const config = getPlanConfig(plan);
  if (config.maxProfessionals === -1) {
    return { allowed: true, current: 0, limit: -1, message: '' };
  }

  const current = await getProfessionalCount(userId);
  const allowed = current < config.maxProfessionals;

  return {
    allowed,
    current,
    limit: config.maxProfessionals,
    message: allowed
      ? `${current}/${config.maxProfessionals} profissionais cadastrados`
      : `Você atingiu o limite de ${config.maxProfessionals} profissional(is) do seu plano. Faça upgrade para adicionar mais.`,
  };
}

export async function hasReachedLimit(userId: string, plan: string): Promise<boolean> {
  const result = await checkAppointmentLimit(userId, plan);
  return !result.allowed;
}

export async function updatePlan(userId: string, plan: PlanType) {
  const { error } = await supabase
    .from('profiles')
    .update({ plan_name: plan })
    .eq('user_id', userId);

  if (error) console.error('Erro ao atualizar plano:', error);
}
