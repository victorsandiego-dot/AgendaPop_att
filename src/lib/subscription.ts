const PLAN_KEY = "agendapop-plan";

export type PlanType = "bronze" | "prata" | "ouro" | "diamante";

export interface Plan {
  id: PlanType;
  name: string;
  subtitle: string;
  price: string;
  features: string[];
  maxAppointments: number; // -1 = unlimited
  maxProfessionals: number; // -1 = unlimited
  hasWhatsAppReminders: boolean;
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "bronze",
    name: "Bronze",
    subtitle: "Grátis",
    price: "R$ 0",
    features: [
      "Até 5 agendamentos por mês",
      "Acesso básico ao sistema",
    ],
    maxAppointments: 5,
    maxProfessionals: 1,
    hasWhatsAppReminders: false,
  },
  {
    id: "prata",
    name: "Prata",
    subtitle: "Pro",
    price: "R$ 29,90/mês",
    features: [
      "Agendamentos ilimitados",
      "Lembretes automáticos por WhatsApp",
    ],
    maxAppointments: -1,
    maxProfessionals: 1,
    hasWhatsAppReminders: true,
    highlight: true,
  },
  {
    id: "ouro",
    name: "Ouro",
    subtitle: "Equipe",
    price: "R$ 79,00/mês",
    features: [
      "Tudo do plano Pro",
      "Até 4 profissionais na mesma agenda",
    ],
    maxAppointments: -1,
    maxProfessionals: 4,
    hasWhatsAppReminders: true,
  },
  {
    id: "diamante",
    name: "Diamante",
    subtitle: "Equipe+",
    price: "R$ 99,00/mês",
    features: [
      "Tudo do plano Ouro",
      "Múltiplos profissionais ilimitados",
    ],
    maxAppointments: -1,
    maxProfessionals: -1,
    hasWhatsAppReminders: true,
  },
];

export function getCurrentPlan(): PlanType {
  return (localStorage.getItem(PLAN_KEY) as PlanType) || "bronze";
}

export function setCurrentPlan(plan: PlanType) {
  localStorage.setItem(PLAN_KEY, plan);
}

export function getPlanConfig(plan: PlanType): Plan {
  return PLANS.find((p) => p.id === plan)!;
}

export function isFreePlan(): boolean {
  return getCurrentPlan() === "bronze";
}

export function getMonthlyAppointmentCount(): number {
  const data = localStorage.getItem("agenda-inteligente-appointments");
  if (!data) return 0;
  const appointments = JSON.parse(data);
  const month = new Date().toISOString().slice(0, 7);
  return appointments.filter((a: any) => a.date.startsWith(month)).length;
}

export function hasReachedLimit(): boolean {
  if (!isFreePlan()) return false;
  const plan = getPlanConfig("bronze");
  return getMonthlyAppointmentCount() >= plan.maxAppointments;
}
