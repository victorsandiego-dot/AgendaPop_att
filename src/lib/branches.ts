import {
  Scissors,
  Heart,
  PawPrint,
  GraduationCap,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type BranchType = "beleza" | "saude" | "pets" | "aulas" | "manutencao";

export interface BranchConfig {
  id: BranchType;
  label: string;
  icon: LucideIcon;
  color: string;
  services: string[];
  extraFieldLabel: string;
  extraFieldPlaceholder: string;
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
  },
  {
    id: "saude",
    label: "Saúde",
    icon: Heart,
    color: "hsl(0 70% 55%)",
    services: ["Consulta", "Retorno", "Exame", "Avaliação", "Procedimento"],
    extraFieldLabel: "Primeira vez ou Retorno?",
    extraFieldPlaceholder: "Primeira vez / Retorno",
  },
  {
    id: "pets",
    label: "Pets",
    icon: PawPrint,
    color: "hsl(25 80% 55%)",
    services: ["Banho", "Tosa", "Banho + Tosa", "Consulta Veterinária", "Vacinação"],
    extraFieldLabel: "Nome e Raça do Pet",
    extraFieldPlaceholder: "Ex: Rex, Golden Retriever",
  },
  {
    id: "aulas",
    label: "Aulas Particulares",
    icon: GraduationCap,
    color: "hsl(210 70% 55%)",
    services: ["Aula Individual", "Pacote Mensal", "Aula em Dupla", "Reforço Escolar", "Preparatório"],
    extraFieldLabel: "Matéria/Assunto",
    extraFieldPlaceholder: "Ex: Matemática, Inglês...",
  },
  {
    id: "manutencao",
    label: "Manutenção Residencial",
    icon: Wrench,
    color: "hsl(45 80% 50%)",
    services: ["Orçamento", "Reparo Urgente", "Instalação", "Manutenção Preventiva", "Reforma"],
    extraFieldLabel: "Descrição do Problema",
    extraFieldPlaceholder: "Descreva brevemente o serviço necessário...",
  },
];

const BRANCH_KEY = "agenda-inteligente-branch";

export function getSelectedBranch(): BranchType | null {
  return localStorage.getItem(BRANCH_KEY) as BranchType | null;
}

export function setSelectedBranch(branch: BranchType) {
  localStorage.setItem(BRANCH_KEY, branch);
}

export function getBranchConfig(branch: BranchType): BranchConfig {
  return BRANCHES.find((b) => b.id === branch)!;
}
