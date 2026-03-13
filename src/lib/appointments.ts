import { supabase } from '@/lib/supabase';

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
  return {
    id: row.id,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    service: row.service,
    date: row.date,
    time: row.time,
    isNew: row.is_new,
    extraField: row.extra_field || undefined,
    price: row.price ? Number(row.price) : undefined,
    status: row.status,
  };
}

export async function getAppointments(userId: string): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'confirmed')
    .order('date', { ascending: true })
    .order('time', { ascending: true });

  if (error) { console.error('Error fetching appointments:', error); return []; }
  return (data || []).map(rowToAppointment);
}

export async function saveAppointment(
  userId: string,
  appt: Omit<Appointment, 'id' | 'isNew'>
): Promise<Appointment | null> {
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      user_id: userId,
      client_name: appt.clientName,
      client_phone: appt.clientPhone,
      service: appt.service,
      date: appt.date,
      time: appt.time,
      is_new: true,
      extra_field: appt.extraField || null,
      price: appt.price || null,
      status: 'confirmed',
    })
    .select()
    .single();

  if (error) { console.error('Error saving appointment:', error); return null; }
  return rowToAppointment(data);
}

export async function updateAppointment(updated: Appointment) {
  const { error } = await supabase
    .from('appointments')
    .update({
      client_name: updated.clientName,
      client_phone: updated.clientPhone,
      service: updated.service,
      date: updated.date,
      time: updated.time,
      extra_field: updated.extraField || null,
      price: updated.price || null,
      is_new: updated.isNew,
    })
    .eq('id', updated.id);

  if (error) console.error('Error updating appointment:', error);
}

export async function deleteAppointment(id: string) {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'cancelled' })
    .eq('id', id);

  if (error) console.error('Error deleting appointment:', error);
}

export async function markAsSeen(id: string) {
  const { error } = await supabase
    .from('appointments')
    .update({ is_new: false })
    .eq('id', id);

  if (error) console.error('Error marking as seen:', error);
}

export async function getBookedTimes(userId: string, date: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('time')
    .eq('user_id', userId)
    .eq('date', date)
    .eq('status', 'confirmed');

  if (error) { console.error('Error fetching booked times:', error); return []; }
  return (data || []).map((r) => r.time);
}

export function generateWhatsAppLink(appt: Appointment, whatsappNumber?: string, template?: string): string {
  const phone = appt.clientPhone.replace(/\D/g, '');
  const tpl = template || 'Olá {nome}, confirmando nosso agendamento de {servico} para amanhã, às {hora}. Até logo!';

  const text = tpl
    .replace('{nome}', appt.clientName)
    .replace('{servico}', appt.service)
    .replace('{hora}', appt.time)
    .replace('{data}', formatDateBR(appt.date))
    .replace('{extra}', appt.extraField || '');

  const message = encodeURIComponent(text);
  return `https://wa.me/55${phone}?text=${message}`;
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
