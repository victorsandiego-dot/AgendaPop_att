export interface Appointment {
  id: string;
  clientName: string;
  clientPhone: string;
  service: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  isNew: boolean;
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
  const message = encodeURIComponent(
    `Olá ${appt.clientName}! 😊\n\nEste é um lembrete do seu agendamento:\n📅 Data: ${formatDateBR(appt.date)}\n⏰ Horário: ${appt.time}\n💇 Serviço: ${appt.service}\n\nTe esperamos! ✨`
  );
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

export const SERVICES = [
  "Corte de Cabelo",
  "Barba",
  "Corte + Barba",
  "Coloração",
  "Hidratação",
  "Manicure",
  "Pedicure",
  "Massagem",
  "Consulta",
  "Outro",
];
