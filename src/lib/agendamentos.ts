import { supabase } from '@/lib/supabase';
import { addMinutes, format } from 'date-fns';

/** Salva data/hora em texto local (sem conversão UTC) */
function toLocalDateTimeString(d: Date): string {
  return format(d, 'yyyy-MM-dd HH:mm:ss');
}

export const DURACAO_PADRAO_MINUTOS = 30;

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

/** Calculate end time: start + duration */
export function calcularFim(inicio: Date, duracaoMinutos: number): Date {
  return addMinutes(inicio, duracaoMinutos);
}

/** Conflito simplificado: mesmo profissional + mesmo texto de data_hora_inicio */
export async function verificarConflito(
  profissionalId: string,
  inicioTexto: string,
  _fim?: string,
  excludeId?: string
): Promise<{ hasConflict: boolean; conflictId?: string }> {
  if (!profissionalId) {
    console.error('verificarConflito chamado sem profissional_id');
    return { hasConflict: false };
  }

  let query = supabase
    .from('agendamentos')
    .select('id')
    .eq('profissional_id', profissionalId)
    .eq('data_hora_inicio', inicioTexto)
    .eq('status', 'confirmado')
    .limit(1);

  if (excludeId) {
    query = query.neq('id', excludeId);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao verificar conflito exato:', error);
    return { hasConflict: false };
  }

  return data && data.length > 0
    ? { hasConflict: true, conflictId: data[0].id }
    : { hasConflict: false };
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
  if (!params.profissionalId) {
    return { success: false, message: 'Profissional não identificado para este agendamento.' };
  }

  const duracaoMinutos = params.duracaoMinutos || DURACAO_PADRAO_MINUTOS;
  const fim = calcularFim(params.inicio, duracaoMinutos);
  const inicioTexto = toLocalDateTimeString(params.inicio);
  const fimTexto = toLocalDateTimeString(fim);

  const { data, error } = await supabase
    .from('agendamentos')
    .insert({
      user_id: params.userId,
      profissional_id: params.profissionalId,
      nome_cliente: params.nomeCliente,
      telefone: params.telefone || null,
      servico: params.servico || null,
      data_hora_inicio: inicioTexto,
      data_hora_fim: fimTexto,
      duracao_minutos: duracaoMinutos,
      status: 'confirmado',
    })
    .select()
    .single();

  if (error) {
    console.error('Erro ao salvar agendamento:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      payload: {
        user_id: params.userId,
        profissional_id: params.profissionalId,
        data_hora_inicio: inicioTexto,
        data_hora_fim: fimTexto,
      },
    });
    return { success: false, message: 'Erro ao salvar agendamento. Tente novamente.' };
  }

  return { success: true, message: 'Agendamento salvo com sucesso!', data };
}

/** Get agendamentos for a specific date */
export async function getAgendamentosDoDia(
  userId: string,
  date: Date
): Promise<Agendamento[]> {
  const dayStart = `${format(date, 'yyyy-MM-dd')} 00:00:00`;
  const dayEnd = `${format(date, 'yyyy-MM-dd')} 23:59:59`;

  const { data, error } = await supabase
    .from('agendamentos')
    .select('*')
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
    profissional_nome: row.profissional_nome || 'Profissional',
  }));
}

/** Get all confirmed agendamentos */
export async function getTodosAgendamentos(userId: string): Promise<Agendamento[]> {
  const { data, error } = await supabase
    .from('agendamentos')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'confirmado')
    .order('data_hora_inicio', { ascending: true });

  if (error) {
    console.error('Erro ao buscar agendamentos:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    ...row,
    profissional_nome: row.profissional_nome || 'Profissional',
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

/** Edit an existing agendamento */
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
  if (!params.profissionalId) {
    return { success: false, message: 'Profissional não identificado para edição.' };
  }

  const duracaoMinutos = params.duracaoMinutos || DURACAO_PADRAO_MINUTOS;
  const fim = calcularFim(params.inicio, duracaoMinutos);
  const inicioTexto = toLocalDateTimeString(params.inicio);
  const fimTexto = toLocalDateTimeString(fim);

  const { error } = await supabase
    .from('agendamentos')
    .update({
      profissional_id: params.profissionalId,
      nome_cliente: params.nomeCliente,
      telefone: params.telefone || null,
      servico: params.servico || null,
      data_hora_inicio: inicioTexto,
      data_hora_fim: fimTexto,
      duracao_minutos: duracaoMinutos,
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
    .from('profissionais')
    .select('id, nome_negocio')
    .eq('user_id', userId);

  if (error) {
    console.error('Erro ao buscar profissionais:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    name: row.nome_negocio || 'Profissional',
  }));
}

/** Generate WhatsApp reminder link */
export function gerarLinkWhatsApp(agendamento: Agendamento, whatsappProfissional?: string): string {
  const phone = (agendamento.telefone || '').replace(/\D/g, '');
  if (!phone) return '';

  const inicio = new Date(agendamento.data_hora_inicio);
  const dataFormatada = format(inicio, 'dd/MM/yyyy');
  const horaFormatada = format(inicio, 'HH:mm');

  const text = `Olá ${agendamento.nome_cliente}, lembrando do seu agendamento${agendamento.servico ? ` de ${agendamento.servico}` : ''} para ${dataFormatada} às ${horaFormatada}. Até logo!`;

  return `https://wa.me/55${phone}?text=${encodeURIComponent(text)}`;
}
