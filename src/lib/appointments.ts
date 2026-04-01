import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';

export interface Appointment {
  id: string;
  clientName: string;
  clientPhone: string;
  service: string;
  date: string;
  time: string;
  isNew: boolean;
  extraField?: string;
  price?: number;
  status?: string;
}

function rowToAppointment(row: any): Appointment {
  const inicio = row.data_hora_inicio ? new Date(row.data_hora_inicio) : null;
  return {
    id: row.id,
    clientName: row.nome_cliente || '',
    clientPhone: row.telefone || '',
    service: row.servico || '',
    date: inicio ? format(inicio, 'yyyy-MM-dd') : '',
    time: inicio ? format(inicio, 'HH:mm') : '',
    isNew: false,
    price: undefined,
    status: row.status,
  };
}

export async function getAppointments(userId: string): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('agendamentos')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'confirmado')
    .order('data_hora_inicio', { ascending: true });

  if (error) { console.error('Error fetching agendamentos:', error); return []; }
  return (data || []).map(rowToAppointment);
}

export async function saveAppointment(
  userId: string,
  appt: Omit<Appointment, 'id' | 'isNew'>
): Promise<Appointment | null> {
  const inicio = new Date(`${appt.date}T${appt.time}:00`);
  const fim = new Date(inicio.getTime() + 30 * 60000);

  const { data, error } = await supabase
    .from('agendamentos')
    .insert({
      user_id: userId,
      profissional_id: userId,
      nome_cliente: appt.clientName,
      telefone: appt.clientPhone,
      servico: appt.service,
      data_hora_inicio: inicio.toISOString(),
      data_hora_fim: fim.toISOString(),
      duracao_minutos: 30,
      status: 'confirmado',
    })
    .select()
    .single();

  if (error) { console.error('Error saving agendamento:', error); return null; }
  return rowToAppointment(data);
}

export async function updateAppointment(updated: Appointment) {
  const inicio = new Date(`${updated.date}T${updated.time}:00`);
  const fim = new Date(inicio.getTime() + 30 * 60000);

  const { error } = await supabase
    .from('agendamentos')
    .update({
      nome_cliente: updated.clientName,
      telefone: updated.clientPhone,
      servico: updated.service,
      data_hora_inicio: inicio.toISOString(),
      data_hora_fim: fim.toISOString(),
    })
    .eq('id', updated.id);

  if (error) console.error('Error updating agendamento:', error);
}

export async function deleteAppointment(id: string) {
  const { error } = await supabase
    .from('agendamentos')
    .update({ status: 'cancelado' })
    .eq('id', id);

  if (error) console.error('Error deleting agendamento:', error);
}

export async function markAsSeen(id: string) {
  // No-op: agendamentos table doesn't have is_new column
  console.log('markAsSeen called for', id);
}

export async function getBookedTimes(userId: string, date: string): Promise<string[]> {
  const dayStart = `${date}T00:00:00`;
  const dayEnd = `${date}T23:59:59`;

  const { data, error } = await supabase
    .from('agendamentos')
    .select('data_hora_inicio')
    .eq('user_id', userId)
    .eq('status', 'confirmado')
    .gte('data_hora_inicio', dayStart)
    .lte('data_hora_inicio', dayEnd);

  if (error) { console.error('Error fetching booked times:', error); return []; }
  return (data || []).map((r) => format(new Date(r.data_hora_inicio), 'HH:mm'));
}

export function generateWhatsAppLink(appt: Appointment, businessName?: string): string {
  let phone = appt.clientPhone.replace(/\D/g, '');
  if (!phone) return '';

  // Avoid duplicating country code
  if (!phone.startsWith('55')) {
    phone = '55' + phone;
  }

  const text = `Olá ${appt.clientName}, seu agendamento de ${appt.service || 'atendimento'} foi confirmado para o dia ${formatDateBR(appt.date)} às ${appt.time}!`;

  // Detect mobile (touch device) vs desktop
  const isMobile = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent)
    || ('ontouchstart' in window && window.innerWidth < 1024);

  if (isMobile) {
    return `whatsapp://send?phone=${phone}&text=${encodeURIComponent(text)}`;
  }
  return `https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
}

/** Opens WhatsApp link correctly on both mobile and desktop, always in a new tab/window */
export function openWhatsAppLink(url: string) {
  if (!url) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function formatDateBR(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
];

export async function getUniqueClients(userId: string): Promise<{ name: string; phone: string; count: number }[]> {
  const appointments = await getAppointments(userId);
  const map = new Map<string, { name: string; phone: string; count: number }>();
  for (const a of appointments) {
    const key = a.clientPhone.replace(/\D/g, '');
    if (!key) continue;
    if (map.has(key)) {
      map.get(key)!.count++;
    } else {
      map.set(key, { name: a.clientName, phone: a.clientPhone, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export async function getRevenueSummary(userId: string) {
  const appointments = await getAppointments(userId);
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const todayAppts = appointments.filter((a) => a.date === today);
  const monthAppts = appointments.filter((a) => a.date.startsWith(month));

  return {
    todayCount: todayAppts.length,
    monthCount: monthAppts.length,
    totalCount: appointments.length,
    todayRevenue: todayAppts.reduce((s, a) => s + (a.price || 0), 0),
    monthRevenue: monthAppts.reduce((s, a) => s + (a.price || 0), 0),
    todayAppts,
    monthAppts,
    allAppts: appointments,
  };
}
