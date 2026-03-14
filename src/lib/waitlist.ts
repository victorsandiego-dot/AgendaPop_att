import { supabase } from '@/lib/supabase';

export async function joinWaitlist(
  userId: string,
  clientName: string,
  clientPhone: string,
  date: string
) {
  const { error } = await supabase.from('waitlist').insert({
    user_id: userId,
    client_name: clientName,
    client_phone: clientPhone,
    date,
  });
  if (error) console.error('Error joining waitlist:', error);
}

export async function getWaitlistForDate(userId: string, date: string) {
  const { data, error } = await supabase
    .from('waitlist')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .eq('notified', false)
    .order('created_at', { ascending: true });

  if (error) { console.error('Error fetching waitlist:', error); return []; }
  return data || [];
}

export async function markWaitlistNotified(ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from('waitlist')
    .update({ notified: true })
    .in('id', ids);

  if (error) console.error('Error marking waitlist notified:', error);
}
