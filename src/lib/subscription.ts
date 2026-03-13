import { supabase } from '@/lib/supabase';

export type PlanType = 'bronze' | 'prata' | 'ouro' | 'diamante';

export interface Plan {
  id: PlanType;
  name: string;
  subtitle: string;
  price: string;
  priceValue: number;
  features: string[];
  maxAppointments: number;
  maxProfessionals: number;
  hasWhatsAppReminders: boolean;
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    subtitle: 'Grátis',
    price: 'R$ 0',
    priceValue: 0,
    features: ['Até 5 agendamentos por mês', 'Acesso básico ao sistema'],
    maxAppointments: 5,
    maxProfessionals: 1,
    hasWhatsAppReminders: false,
  },
  {
    id: 'prata',
    name: 'Prata',
    subtitle: 'Pro',
    price: 'R$ 29,90/mês',
    priceValue: 29.90,
    features: ['Agendamentos ilimitados', 'Lembretes automáticos por WhatsApp'],
    maxAppointments: -1,
    maxProfessionals: 1,
    hasWhatsAppReminders: true,
    highlight: true,
  },
  {
    id: 'ouro',
    name: 'Ouro',
    subtitle: 'Equipe',
    price: 'R$ 79,00/mês',
    priceValue: 79.00,
    features: ['Tudo do plano Pro', 'Até 4 profissionais na mesma agenda'],
    maxAppointments: -1,
    maxProfessionals: 4,
    hasWhatsAppReminders: true,
  },
  {
    id: 'diamante',
    name: 'Diamante',
    subtitle: 'Equipe+',
    price: 'R$ 99,00/mês',
    priceValue: 99.00,
    features: ['Tudo do plano Ouro', 'Múltiplos profissionais ilimitados'],
    maxAppointments: -1,
    maxProfessionals: -1,
    hasWhatsAppReminders: true,
  },
];

export function getPlanConfig(plan: PlanType): Plan {
  return PLANS.find((p) => p.id === plan)!;
}

export function isFreePlan(plan: string): boolean {
  return plan === 'bronze';
}

export async function getMonthlyAppointmentCount(userId: string): Promise<number> {
  const month = new Date().toISOString().slice(0, 7);
  const startDate = `${month}-01`;
  const endDate = `${month}-31`;

  const { count, error } = await supabase
    .from('appointments')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'confirmed')
    .gte('date', startDate)
    .lte('date', endDate);

  if (error) { console.error('Error counting appointments:', error); return 0; }
  return count || 0;
}

export async function hasReachedLimit(userId: string, plan: string): Promise<boolean> {
  if (!isFreePlan(plan)) return false;
  const count = await getMonthlyAppointmentCount(userId);
  return count >= getPlanConfig('bronze').maxAppointments;
}

export async function updatePlan(userId: string, plan: PlanType) {
  const { error } = await supabase
    .from('profiles')
    .update({ plan })
    .eq('user_id', userId);

  if (error) console.error('Error updating plan:', error);
}
