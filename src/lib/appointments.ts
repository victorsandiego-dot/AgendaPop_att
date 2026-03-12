import { getSelectedBranch, getBranchConfig } from "@/lib/branches";

export interface Appointment {
  id: string;
  clientName: string;
  clientPhone: string;
  service: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  isNew: boolean;
  extraField?: string;
  price?: number;
}

const STORAGE_KEY = "agenda-inteligente-appointments";

export function getAppointments(): Appointment[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveAppointment(appt: Omit<Appointment, "id" | "isNew">): Appointment {
  const appointments = getAppointments();
  const newAppt: Appointment = {
    ...appt,
    id: crypto.randomUUID(),
    isNew: true,
  };
  appointments.push(newAppt);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  return newAppt;
}

export function updateAppointment(updated: Appointment) {
  const appointments = getAppointments();
  const idx = appointments.findIndex((a) => a.id === updated.id);
  if (idx !== -1) {
    appointments[idx] = updated;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  }
}

export function deleteAppointment(id: string) {
  const appointments = getAppointments().filter((a) => a.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

export function markAsSeen(id: string) {
  const appointments = getAppointments();
  const updated = appointments.map((a) =>
    a.id === id ? { ...a, isNew: false } : a
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function getBookedTimes(date: string): string[] {
  return getAppointments()
    .filter((a) => a.date === date)
    .map((a) => a.time);
}

export function generateWhatsAppLink(appt: Appointment): string {
  const phone = appt.clientPhone.replace(/\D/g, "");
  const branch = getSelectedBranch();
  const config = branch ? getBranchConfig(branch) : null;
  const template = config?.whatsappTemplate || "Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!";

  const text = template
    .replace("{nome}", appt.clientName)
    .replace("{servico}", appt.service)
    .replace("{hora}", appt.time)
    .replace("{data}", formatDateBR(appt.date))
    .replace("{extra}", appt.extraField || "");

  const message = encodeURIComponent(text);
  return `https://wa.me/55${phone}?text=${message}`;
}

export function formatDateBR(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

export const TIME_SLOTS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
];

export function getUniqueClients(): { name: string; phone: string; count: number }[] {
  const appointments = getAppointments();
  const map = new Map<string, { name: string; phone: string; count: number }>();
  for (const a of appointments) {
    const key = a.clientPhone.replace(/\D/g, "");
    if (map.has(key)) {
      map.get(key)!.count++;
    } else {
      map.set(key, { name: a.clientName, phone: a.clientPhone, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function getRevenueSummary() {
  const appointments = getAppointments();
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const todayAppts = appointments.filter((a) => a.date === today);
  const monthAppts = appointments.filter((a) => a.date.startsWith(month));

  const todayCount = todayAppts.length;
  const monthCount = monthAppts.length;
  const totalCount = appointments.length;

  const todayRevenue = todayAppts.reduce((s, a) => s + (a.price || 0), 0);
  const monthRevenue = monthAppts.reduce((s, a) => s + (a.price || 0), 0);

  return { todayCount, monthCount, totalCount, todayRevenue, monthRevenue, todayAppts, monthAppts, allAppts: appointments };
}
