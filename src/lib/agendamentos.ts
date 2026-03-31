import { supabase } from '@/lib/supabase';
import { addMinutes, format } from 'date-fns';

export interface Agendamento {
  id: string;
  user_id: string;
  profissional_id: string;
  profissional_nome?: string;
  nome_cliente: string;
  telefone?: string;
  servico?: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  duracao_minutos: number;
  status: string;
  created_at: string;
}

/** Calculate end time: start + duration + 15min interval */
export function calcularFim(inicio: Date, duracaoMinutos: number): Date {
  return addMinutes(inicio, duracaoMinutos + 15);
}

/** Check time overlap for same professional */
export async function verificarConflito(
  profissionalId: string,
  inicio: string,
  fim: string,
  excludeId?: string
): Promise<boolean> {
  let query = supabase
    .from('agendamentos')
    .select('id')
    .eq('profissional_id', profissionalId)
    .eq('status', 'confirmado')
    .lt('data_hora_inicio', fim)
    .gt('data_hora_fim', inicio);

  if (excludeId) {
    query = query.neq('id', excludeId);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao verificar conflito:', error);
    return false;
  }
  return (data?.length || 0) > 0;
}

/** Save a new agendamento */
export async function salvarAgendamento(params: {
  userId: string;
  profissionalId: string;
  nomeCliente: string;
  telefone?: string;
  servico?: string;
  inicio: Date;
  duracaoMinutos: number;
}): Promise<{ success: boolean; message: string; data?: Agendamento }> {
  const fim = calcularFim(params.inicio, params.duracaoMinutos);
  const inicioISO = params.inicio.toISOString();
  const fimISO = fim.toISOString();

  const conflito = await verificarConflito(params.profissionalId, inicioISO, fimISO);
  if (conflito) {
    return {
      success: false,
      message: 'Já existe um agendamento para este profissional neste horário. Escolha outro horário.',
    };
  }

  const { data, error } = await supabase
    .from('agendamentos')
    .insert({
      user_id: params.userId,
      profissional_id: params.profissionalId,
      nome_cliente: params.nomeCliente,
      telefone: params.telefone || null,
      servico: params.servico || null,
      data_hora_inicio: inicioISO,
      data_hora_fim: fimISO,
      duracao_minutos: params.duracaoMinutos,
      status: 'confirmado',
    })
    .select()
    .single();

  if (error) {
    console.error('Erro ao salvar agendamento:', error);
    return { success: false, message: 'Erro ao salvar agendamento. Tente novamente.' };
  }

  return { success: true, message: 'Agendamento salvo com sucesso!', data };
}

/** Get agendamentos for a specific date */
export async function getAgendamentosDoDia(
  userId: string,
  date: Date
): Promise<Agendamento[]> {
  const dayStart = format(date, "yyyy-MM-dd'T'00:00:00");
  const dayEnd = format(date, "yyyy-MM-dd'T'23:59:59");

  const { data, error } = await supabase
    .from('agendamentos')
    .select('*, professionals(name)')
    .eq('user_id', userId)
    .gte('data_hora_inicio', dayStart)
    .lte('data_hora_inicio', dayEnd)
    .order('data_hora_inicio', { ascending: true });

  if (error) {
    console.error('Erro ao buscar agendamentos:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    ...row,
    profissional_nome: row.professionals?.name || 'Profissional',
  }));
}

/** Get all confirmed agendamentos */
export async function getTodosAgendamentos(userId: string): Promise<Agendamento[]> {
  const { data, error } = await supabase
    .from('agendamentos')
    .select('*, professionals(name)')
    .eq('user_id', userId)
    .eq('status', 'confirmado')
    .order('data_hora_inicio', { ascending: true });

  if (error) {
    console.error('Erro ao buscar agendamentos:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    ...row,
    profissional_nome: row.professionals?.name || 'Profissional',
  }));
}

/** Cancel agendamento */
export async function cancelarAgendamento(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('agendamentos')
    .update({ status: 'cancelado' })
    .eq('id', id);

  if (error) {
    console.error('Erro ao cancelar agendamento:', error);
    return false;
  }
  return true;
}

/** Edit an existing agendamento with conflict check */
export async function editarAgendamento(
  id: string,
  params: {
    profissionalId: string;
    nomeCliente: string;
    telefone?: string;
    servico?: string;
    inicio: Date;
    duracaoMinutos: number;
  }
): Promise<{ success: boolean; message: string }> {
  const fim = calcularFim(params.inicio, params.duracaoMinutos);
  const inicioISO = params.inicio.toISOString();
  const fimISO = fim.toISOString();

  const conflito = await verificarConflito(params.profissionalId, inicioISO, fimISO, id);
  if (conflito) {
    return {
      success: false,
      message: 'Conflito de horário com outro agendamento deste profissional.',
    };
  }

  const { error } = await supabase
    .from('agendamentos')
    .update({
      profissional_id: params.profissionalId,
      nome_cliente: params.nomeCliente,
      telefone: params.telefone || null,
      servico: params.servico || null,
      data_hora_inicio: inicioISO,
      data_hora_fim: fimISO,
      duracao_minutos: params.duracaoMinutos,
    })
    .eq('id', id);

  if (error) {
    console.error('Erro ao editar agendamento:', error);
    return { success: false, message: 'Erro ao editar agendamento.' };
  }

  return { success: true, message: 'Agendamento atualizado com sucesso!' };
}

/** Get professionals for a user */
export async function getProfissionais(userId: string): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from('professionals')
    .select('id, name')
    .eq('user_id', userId)
    .order('name');

  if (error) {
    console.error('Erro ao buscar profissionais:', error);
    return [];
  }
  return data || [];
}

/** Generate WhatsApp reminder link */
export function gerarLinkWhatsApp(agendamento: Agendamento, whatsappProfissional?: string): string {
  const phone = (agendamento.telefone || '').replace(/\D/g, '');
  if (!phone) return '';

  const inicio = new Date(agendamento.data_hora_inicio);
  const dataFormatada = format(inicio, "dd/MM/yyyy");
  const horaFormatada = format(inicio, "HH:mm");

  const text = `Olá ${agendamento.nome_cliente}, lembrando do seu agendamento${agendamento.servico ? ` de ${agendamento.servico}` : ''} para ${dataFormatada} às ${horaFormatada}. Até logo!`;

  return `https://wa.me/55${phone}?text=${encodeURIComponent(text)}`;
}
