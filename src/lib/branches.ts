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
} from "lucide-react";

export type BranchType = "beleza" | "saude" | "pets" | "aulas" | "manutencao" | "pilates" | "personal" | "outros";

export interface BranchConfig {
  id: BranchType;
  label: string;
  icon: LucideIcon;
  color: string;
  services: string[];
  extraFieldLabel: string;
  extraFieldPlaceholder: string;
  whatsappTemplate?: string;
}

export const BRANCHES: BranchConfig[] = [
  {
    id: "beleza",
    label: "Beleza",
    icon: Scissors,
    color: "hsl(330 70% 55%)",
    services: ["Corte", "Manicure", "Pedicure", "Coloração", "Hidratação", "Escova", "Barba", "Corte + Barba"],
    extraFieldLabel: "Preferência de profissional",
    extraFieldPlaceholder: "Ex: Maria, João...",
    whatsappTemplate: "Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!",
  },
  {
    id: "saude",
    label: "Saúde",
    icon: Heart,
    color: "hsl(0 70% 55%)",
    services: ["Consulta", "Retorno", "Exame", "Avaliação", "Procedimento"],
    extraFieldLabel: "Primeira vez ou Retorno?",
    extraFieldPlaceholder: "Primeira vez / Retorno",
    whatsappTemplate: "Olá {nome}, confirmando sua consulta de {servico} às {hora}. Por favor, chegue com 20 minutos de antecedência.",
  },
  {
    id: "pets",
    label: "Pets",
    icon: PawPrint,
    color: "hsl(25 80% 55%)",
    services: ["Banho", "Tosa", "Banho + Tosa", "Consulta Veterinária", "Vacinação"],
    extraFieldLabel: "Nome e Raça do Pet",
    extraFieldPlaceholder: "Ex: Rex, Golden Retriever",
    whatsappTemplate: "Olá! Confirmando o {servico} do {extra} para as {hora}. Estamos ansiosos para recebê-lo!",
  },
  {
    id: "aulas",
    label: "Aulas Particulares",
    icon: GraduationCap,
    color: "hsl(210 70% 55%)",
    services: ["Aula Individual", "Pacote Mensal", "Aula em Dupla", "Reforço Escolar", "Preparatório"],
    extraFieldLabel: "Matéria/Assunto",
    extraFieldPlaceholder: "Ex: Matemática, Inglês...",
    whatsappTemplate: "Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!",
  },
  {
    id: "manutencao",
    label: "Manutenção Residencial",
    icon: Wrench,
    color: "hsl(45 80% 50%)",
    services: ["Orçamento", "Reparo Urgente", "Instalação", "Manutenção Preventiva", "Reforma"],
    extraFieldLabel: "Descrição do Problema",
    extraFieldPlaceholder: "Descreva brevemente o serviço necessário...",
    whatsappTemplate: "Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!",
  },
  {
    id: "pilates",
    label: "Pilates",
    icon: PersonStanding,
    color: "hsl(280 60% 55%)",
    services: ["Aula Experimental", "Sessão Individual", "Sessão em Grupo"],
    extraFieldLabel: "Nível",
    extraFieldPlaceholder: "Iniciante / Intermediário / Avançado",
    whatsappTemplate: "Oi {nome}! Tudo pronto para nossa aula de {servico} às {hora}? Não esqueça a garrafinha de água e a toalha! Até já.",
  },
  {
    id: "personal",
    label: "Personal Trainer",
    icon: Dumbbell,
    color: "hsl(150 60% 40%)",
    services: ["Avaliação Física", "Treino Presencial", "Consultoria Online"],
    extraFieldLabel: "Objetivo",
    extraFieldPlaceholder: "Emagrecimento / Hipertrofia / Saúde",
    whatsappTemplate: "Oi {nome}! Tudo pronto para nossa aula de {servico} às {hora}? Não esqueça a garrafinha de água e a toalha! Até já.",
  },
  {
    id: "outros",
    label: "Outros (Personalizado)",
    icon: Settings,
    color: "hsl(200 20% 50%)",
    services: [],
    extraFieldLabel: "",
    extraFieldPlaceholder: "",
    whatsappTemplate: "Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!",
  },
];

const BRANCH_KEY = "agenda-inteligente-branch";
const CUSTOM_BRANCH_KEY = "agenda-inteligente-custom-branch";

export interface CustomBranchData {
  branchName: string;
  services: string[];
  extraFieldLabel: string;
  extraFieldPlaceholder: string;
}

export function getSelectedBranch(): BranchType | null {
  return localStorage.getItem(BRANCH_KEY) as BranchType | null;
}

export function setSelectedBranch(branch: BranchType) {
  localStorage.setItem(BRANCH_KEY, branch);
}

export function getCustomBranchData(): CustomBranchData | null {
  const data = localStorage.getItem(CUSTOM_BRANCH_KEY);
  return data ? JSON.parse(data) : null;
}

export function setCustomBranchData(data: CustomBranchData) {
  localStorage.setItem(CUSTOM_BRANCH_KEY, JSON.stringify(data));
}

export function getBranchConfig(branch: BranchType): BranchConfig {
  if (branch === "outros") {
    const custom = getCustomBranchData();
    const base = BRANCHES.find((b) => b.id === "outros")!;
    if (custom) {
      return {
        ...base,
        label: custom.branchName || "Personalizado",
        services: custom.services.length > 0 ? custom.services : ["Atendimento"],
        extraFieldLabel: custom.extraFieldLabel || "",
        extraFieldPlaceholder: custom.extraFieldPlaceholder || "",
      };
    }
    return base;
  }
  return BRANCHES.find((b) => b.id === branch)!;
}
