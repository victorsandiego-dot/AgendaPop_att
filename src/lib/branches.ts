import {
  Scissors,
  Heart,
  PawPrint,
  GraduationCap,
  Wrench,
  Dumbbell,
  PersonStanding,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export type BranchType = 'beleza' | 'saude' | 'pets' | 'aulas' | 'manutencao' | 'pilates' | 'personal' | 'outros';

export interface BranchConfig {
  id: BranchType;
  label: string;
  icon: LucideIcon;
  color: string;
  services: string[];
  /** Duration in minutes per service. Falls back to 30 if not specified. */
  serviceDurations?: Record<string, number>;
  extraFieldLabel: string;
  extraFieldPlaceholder: string;
  whatsappTemplate?: string;
}

/** Get the duration (minutes) for a given service within a branch config */
export function getServiceDuration(config: BranchConfig, serviceName: string): number {
  return config.serviceDurations?.[serviceName] ?? 30;
}

/** Get the total duration for multiple selected services (sum of individual durations) */
export function getTotalServiceDuration(config: BranchConfig, serviceNames: string[]): number {
  if (serviceNames.length === 0) return 30;
  return serviceNames.reduce((total, s) => total + getServiceDuration(config, s), 0);
}

export const BRANCHES: BranchConfig[] = [
  {
    id: 'beleza',
    label: 'Beleza',
    icon: Scissors,
    color: 'hsl(330 70% 55%)',
    services: ['Corte', 'Manicure', 'Pedicure', 'Coloração', 'Hidratação', 'Escova', 'Barba', 'Corte + Barba'],
    serviceDurations: { 'Corte': 30, 'Manicure': 45, 'Pedicure': 45, 'Coloração': 90, 'Hidratação': 60, 'Escova': 45, 'Barba': 20, 'Corte + Barba': 45 },
    extraFieldLabel: 'Preferência de profissional',
    extraFieldPlaceholder: 'Ex: Maria, João...',
    whatsappTemplate: 'Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!',
  },
  {
    id: 'saude',
    label: 'Saúde',
    icon: Heart,
    color: 'hsl(0 70% 55%)',
    services: ['Consulta', 'Retorno', 'Exame', 'Avaliação', 'Procedimento'],
    serviceDurations: { 'Consulta': 30, 'Retorno': 20, 'Exame': 60, 'Avaliação': 45, 'Procedimento': 60 },
    extraFieldLabel: 'Primeira vez ou Retorno?',
    extraFieldPlaceholder: 'Primeira vez / Retorno',
    whatsappTemplate: 'Olá {nome}, confirmando sua consulta de {servico} às {hora}. Por favor, chegue com 20 minutos de antecedência.',
  },
  {
    id: 'pets',
    label: 'Pets',
    icon: PawPrint,
    color: 'hsl(25 80% 55%)',
    services: ['Banho', 'Tosa', 'Banho + Tosa', 'Consulta Veterinária', 'Vacinação'],
    serviceDurations: { 'Banho': 60, 'Tosa': 45, 'Banho + Tosa': 90, 'Consulta Veterinária': 30, 'Vacinação': 20 },
    extraFieldLabel: 'Nome e Raça do Pet',
    extraFieldPlaceholder: 'Ex: Rex, Golden Retriever',
    whatsappTemplate: 'Olá! Confirmando o {servico} do {extra} para as {hora}. Estamos ansiosos para recebê-lo!',
  },
  {
    id: 'aulas',
    label: 'Aulas Particulares',
    icon: GraduationCap,
    color: 'hsl(210 70% 55%)',
    services: ['Aula Individual', 'Pacote Mensal', 'Aula em Dupla', 'Reforço Escolar', 'Preparatório'],
    serviceDurations: { 'Aula Individual': 60, 'Pacote Mensal': 60, 'Aula em Dupla': 60, 'Reforço Escolar': 60, 'Preparatório': 90 },
    extraFieldLabel: 'Matéria/Assunto',
    extraFieldPlaceholder: 'Ex: Matemática, Inglês...',
    whatsappTemplate: 'Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!',
  },
  {
    id: 'manutencao',
    label: 'Manutenção Residencial',
    icon: Wrench,
    color: 'hsl(45 80% 50%)',
    services: ['Orçamento', 'Reparo Urgente', 'Instalação', 'Manutenção Preventiva', 'Reforma'],
    serviceDurations: { 'Orçamento': 30, 'Reparo Urgente': 60, 'Instalação': 90, 'Manutenção Preventiva': 60, 'Reforma': 120 },
    extraFieldLabel: 'Descrição do Problema',
    extraFieldPlaceholder: 'Descreva brevemente o serviço necessário...',
    whatsappTemplate: 'Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!',
  },
  {
    id: 'pilates',
    label: 'Pilates',
    icon: PersonStanding,
    color: 'hsl(280 60% 55%)',
    services: ['Aula Experimental', 'Sessão Individual', 'Sessão em Grupo'],
    serviceDurations: { 'Aula Experimental': 50, 'Sessão Individual': 50, 'Sessão em Grupo': 50 },
    extraFieldLabel: 'Nível',
    extraFieldPlaceholder: 'Iniciante / Intermediário / Avançado',
    whatsappTemplate: 'Oi {nome}! Tudo pronto para nossa aula de {servico} às {hora}? Não esqueça a garrafinha de água e a toalha! Até já.',
  },
  {
    id: 'personal',
    label: 'Personal Trainer',
    icon: Dumbbell,
    color: 'hsl(150 60% 40%)',
    services: ['Avaliação Física', 'Treino Presencial', 'Consultoria Online'],
    serviceDurations: { 'Avaliação Física': 60, 'Treino Presencial': 60, 'Consultoria Online': 45 },
    extraFieldLabel: 'Objetivo',
    extraFieldPlaceholder: 'Emagrecimento / Hipertrofia / Saúde',
    whatsappTemplate: 'Oi {nome}! Tudo pronto para nossa aula de {servico} às {hora}? Não esqueça a garrafinha de água e a toalha! Até já.',
  },
  {
    id: 'outros',
    label: 'Outros (Personalizado)',
    icon: Settings,
    color: 'hsl(200 20% 50%)',
    services: [],
    extraFieldLabel: '',
    extraFieldPlaceholder: '',
    whatsappTemplate: 'Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!',
  },
];

export function getBranchConfig(branchType: string, customData?: Record<string, any> | null): BranchConfig {
  if (branchType === 'outros' && customData) {
    const base = BRANCHES.find((b) => b.id === 'outros')!;
    return {
      ...base,
      label: (customData.branchName as string) || 'Personalizado',
      services: Array.isArray(customData.services) && customData.services.length > 0 ? customData.services : ['Atendimento'],
      extraFieldLabel: (customData.extraFieldLabel as string) || '',
      extraFieldPlaceholder: (customData.extraFieldPlaceholder as string) || '',
    };
  }
  return BRANCHES.find((b) => b.id === branchType) || BRANCHES[0];
}
