import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const PLAN_MAP: Record<string, string> = {
  'aae002d50bd540a3b421b2503ff3d183': 'prata',
  '14c4d182399b45deb31476cefa35e335': 'ouro',
  'cf30a47802b54422b812a59807c51c05': 'diamante',
  'ba164f133d3241d3b68ace5a044dbd1c': 'platina',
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

    // ── Handle subscription_preapproval (recurring subscriptions) ──
    if (
      type === 'subscription_preapproval' ||
      action.startsWith('subscription_preapproval.')
    ) {
      const preapprovalId = body.data?.id;
      if (!preapprovalId) {
        console.log('No preapproval id, ignoring');
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Fetch subscription details from MP API
      const mpRes = await fetch(
        `https://api.mercadopago.com/preapproval/${preapprovalId}`,
        { headers: { Authorization: `Bearer ${mpToken}` } }
      );
      const sub = await mpRes.json();
      console.log('MP subscription data:', JSON.stringify(sub));

      const status = (sub.status || '').toLowerCase();
      const isActive = status === 'authorized' || status === 'active';
      const payerEmail = sub.payer_email || sub.payer?.email || '';
      const planId = sub.preapproval_plan_id || '';
      const plan = PLAN_MAP[planId] || null;

      if (!payerEmail) {
        console.error('No payer email in subscription', preapprovalId);
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Find user by email
      const { data: authUsers } = await supabase.auth.admin.listUsers();
      const matchedUser = authUsers?.users?.find(
        (u: any) => u.email?.toLowerCase() === payerEmail.toLowerCase()
      );

      if (!matchedUser) {
        console.error('User not found for email:', payerEmail);
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const userId = matchedUser.id;

      if (isActive && plan) {
        // Update profile plan
        await supabase
          .from('profiles')
          .update({
            plano: plan,
            mp_subscription_id: String(preapprovalId),
            status_assinatura: 'ativo',
          })
          .eq('user_id', userId);

        console.log(`User ${userId} upgraded to ${plan}`);
      } else if (status === 'cancelled' || status === 'paused') {
        // Downgrade to free
        await supabase
          .from('profiles')
          .update({
            plano: 'gratuito',
            status_assinatura: status,
          })
          .eq('user_id', userId);

        console.log(`User ${userId} downgraded - subscription ${status}`);
      }

      // Record in payments table
      await supabase.from('payments').insert({
        user_id: userId,
        plan: plan || 'unknown',
        status: status,
        provider: 'mercadopago',
        external_id: String(preapprovalId),
        amount: sub.auto_recurring?.transaction_amount || 0,
      }).then(({ error }) => {
        if (error) console.error('Error recording payment:', error);
      });

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Handle regular payments (one-time) ──
    if (type === 'payment' || action === 'payment.updated' || action === 'payment.created') {
      const paymentId = body.data?.id;
      if (!paymentId) {
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const mpResponse = await fetch(
        `https://api.mercadopago.com/v1/payments/${paymentId}`,
        { headers: { Authorization: `Bearer ${mpToken}` } }
      );
      const payment = await mpResponse.json();

      if (payment.status === 'approved') {
        const userId = payment.metadata?.user_id;
        const plan = payment.metadata?.plan;

        if (userId && plan) {
          await supabase
            .from('profiles')
            .update({ plano: plan })
            .eq('user_id', userId);

          await supabase.from('payments').insert({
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
