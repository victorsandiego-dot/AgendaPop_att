import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { nomeCliente, data, hora, profissionalNome, emailCliente } = await req.json();

    if (!nomeCliente || !data || !hora || !profissionalNome || !emailCliente) {
      return new Response(
        JSON.stringify({ error: 'Campos obrigatórios: nomeCliente, data, hora, profissionalNome, emailCliente' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const brevoApiKey = Deno.env.get('BREVO_API_KEY');
    if (!brevoApiKey) {
      console.error('BREVO_API_KEY não configurada');
      return new Response(
        JSON.stringify({ error: 'Configuração de e-mail ausente' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background-color:#f4f4f7;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f7;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#6C63FF,#4F46E5);padding:30px 40px;text-align:center;">
              <h1 style="color:#ffffff;margin:0;font-size:24px;">✅ Agendamento Confirmado</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 40px;">
              <p style="font-size:16px;color:#333333;margin:0 0 20px;">
                Olá <strong>${nomeCliente}</strong>, seu agendamento foi confirmado com sucesso!
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8f9fc;border-radius:8px;padding:20px;margin-bottom:20px;">
                <tr>
                  <td style="padding:8px 16px;font-size:14px;color:#666;">📅 <strong>Data:</strong></td>
                  <td style="padding:8px 16px;font-size:14px;color:#333;text-align:right;">${data}</td>
                </tr>
                <tr>
                  <td style="padding:8px 16px;font-size:14px;color:#666;">🕐 <strong>Hora:</strong></td>
                  <td style="padding:8px 16px;font-size:14px;color:#333;text-align:right;">${hora}</td>
                </tr>
                <tr>
                  <td style="padding:8px 16px;font-size:14px;color:#666;">👤 <strong>Profissional:</strong></td>
                  <td style="padding:8px 16px;font-size:14px;color:#333;text-align:right;">${profissionalNome}</td>
                </tr>
              </table>
              <p style="font-size:13px;color:#999999;margin:20px 0 0;text-align:center;">
                Este e-mail foi enviado automaticamente pelo AgendaPop.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const brevoResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': brevoApiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'AgendaPop', email: 'vcr_romeg@hotmail.com' },
        to: [{ email: emailCliente, name: nomeCliente }],
        subject: `Agendamento confirmado — ${data} às ${hora}`,
        htmlContent,
      }),
    });

    const result = await brevoResponse.json();

    if (!brevoResponse.ok) {
      console.error('Erro Brevo:', result);
      return new Response(
        JSON.stringify({ error: 'Falha ao enviar e-mail', details: result }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, messageId: result.messageId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Erro na Edge Function:', error);
    return new Response(
      JSON.stringify({ error: 'Erro interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
