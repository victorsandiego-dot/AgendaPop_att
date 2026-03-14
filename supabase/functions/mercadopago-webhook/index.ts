import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { type, data } = body;

    // Mercado Pago sends notification with type and data
    if (type === 'payment' || body.action === 'payment.updated' || body.action === 'payment.created') {
      const paymentId = data?.id || body.data?.id;
      if (!paymentId) {
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')!;

      // Fetch payment details from Mercado Pago
      const mpResponse = await fetch(
        `https://api.mercadopago.com/v1/payments/${paymentId}`,
        { headers: { Authorization: `Bearer ${mpToken}` } }
      );
      const payment = await mpResponse.json();

      if (payment.status === 'approved') {
        const userId = payment.metadata?.user_id;
        const plan = payment.metadata?.plan;

        if (userId && plan) {
          const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
          );

          // Update user plan
          await supabase
            .from('profiles')
            .update({ plan })
            .eq('user_id', userId);

          // Record payment
          await supabase
            .from('payments')
            .insert({
              user_id: userId,
              plan,
              status: 'approved',
              provider: 'mercadopago',
              external_id: String(paymentId),
              amount: payment.transaction_amount,
            });
        }
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
