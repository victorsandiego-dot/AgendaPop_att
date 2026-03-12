const SETTINGS_KEY = "agenda-inteligente-settings";

export interface ProfessionalSettings {
  businessName: string;
  whatsappNumber: string; // com DDD, ex: 11999999999
  workDays: number[]; // 0=Dom, 1=Seg ... 6=Sáb
  workStartTime: string; // HH:mm
  workEndTime: string; // HH:mm
}

const DEFAULT_SETTINGS: ProfessionalSettings = {
  businessName: "",
  whatsappNumber: "",
  workDays: [1, 2, 3, 4, 5], // Seg-Sex
  workStartTime: "08:00",
  workEndTime: "18:00",
};

export function getSettings(): ProfessionalSettings {
  const data = localStorage.getItem(SETTINGS_KEY);
  return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
}

export function saveSettings(settings: ProfessionalSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
