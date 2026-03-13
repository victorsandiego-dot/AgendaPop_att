// Mercado Pago Webhook Handler
// Deploy this as a Supabase Edge Function or Vercel API route
//
// For Vercel: move to /api/mercadopago/webhook.ts
// For Supabase Edge Functions: move to supabase/functions/mercadopago-webhook/index.ts
//
// Environment variables needed:
// - MERCADOPAGO_ACCESS_TOKEN: Your Mercado Pago access token
// - SUPABASE_URL: Your Supabase project URL
// - SUPABASE_SERVICE_ROLE_KEY: Service role key for admin operations

/*
// Vercel API Route version:

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { type, data } = req.body;

    if (type === 'payment') {
      const paymentId = data.id;

      // Fetch payment details from Mercado Pago
      const mpResponse = await fetch(
        `https://api.mercadopago.com/v1/payments/${paymentId}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
          },
        }
      );

      const payment = await mpResponse.json();

      if (payment.status === 'approved') {
        const userId = payment.metadata?.user_id;
        const plan = payment.metadata?.plan;

        if (userId && plan) {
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

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
*/

// Supabase Edge Function version:
/*
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, data } = await req.json();

    if (type === 'payment') {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );

      const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')!;
      const paymentId = data.id;

      const mpResponse = await fetch(
        `https://api.mercadopago.com/v1/payments/${paymentId}`,
        { headers: { Authorization: `Bearer ${mpToken}` } }
      );

      const payment = await mpResponse.json();

      if (payment.status === 'approved') {
        const userId = payment.metadata?.user_id;
        const plan = payment.metadata?.plan;

        if (userId && plan) {
          await supabase.from('profiles').update({ plan }).eq('user_id', userId);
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
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
*/

export {};
