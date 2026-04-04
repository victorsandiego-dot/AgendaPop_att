import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const PLAN_CONFIG: Record<string, { plan_name: string; max_slots: number }> = {
  ouro:     { plan_name: 'Ouro',     max_slots: 3 },
  diamante: { plan_name: 'Diamante', max_slots: 8 },
  platina:  { plan_name: 'Platina',  max_slots: 999 },
  prata:    { plan_name: 'Prata',    max_slots: 1 },
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || Deno.env.get('MERCADOPAGO_ACCESS_TOKEN');
  if (!mpToken) {
    console.error('MP_ACCESS_TOKEN not configured');
    return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  try {
    const body = await req.json();
    console.log('Webhook received:', JSON.stringify(body));

    const action = body.action || '';
    const type = body.type || '';

    // Only handle payment events
    if (type !== 'payment' && action !== 'payment.updated' && action !== 'payment.created') {
      console.log('Ignoring non-payment event:', type, action);
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const paymentId = body.data?.id;
    if (!paymentId) {
      console.log('No payment id, ignoring');
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch real payment status from Mercado Pago API
    const mpResponse = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      { headers: { Authorization: `Bearer ${mpToken}` } }
    );
    const payment = await mpResponse.json();
    console.log('MP payment data:', JSON.stringify({
      id: payment.id,
      status: payment.status,
      metadata: payment.metadata,
      external_reference: payment.external_reference,
    }));

    if (payment.status !== 'approved') {
      console.log('Payment not approved, status:', payment.status);
      // Log non-approved payment
      const userId = payment.metadata?.user_id || payment.external_reference;
      if (userId) {
        await supabase.from('payments').insert({
          user_id: userId,
          plan: payment.metadata?.plan || 'unknown',
          status: payment.status || 'unknown',
          mp_payment_id: String(paymentId),
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Payment approved — extract user and plan from metadata
    const userId = payment.metadata?.user_id || payment.external_reference;
    const planKey = (payment.metadata?.plan || '').toLowerCase().trim();

    if (!userId) {
      console.error('No user_id in metadata or external_reference');
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const config = PLAN_CONFIG[planKey];
    if (!config) {
      console.error('Unknown plan:', planKey);
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Calculate expiration: 30 days from now
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // Update user profile
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        plan_name: config.plan_name,
        max_slots: config.max_slots,
        subscription_expires_at: expiresAt.toISOString(),
      })
      .eq('user_id', userId);

    if (updateError) {
      console.error('Error updating profile:', updateError);
    } else {
      console.log(`User ${userId} upgraded to ${config.plan_name} (max_slots: ${config.max_slots}, expires: ${expiresAt.toISOString()})`);
    }

    // Log approved payment
    const { error: paymentError } = await supabase.from('payments').insert({
      user_id: userId,
      plan: config.plan_name,
      status: 'approved',
      mp_payment_id: String(paymentId),
    });

    if (paymentError) {
      console.error('Error logging payment:', paymentError);
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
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
