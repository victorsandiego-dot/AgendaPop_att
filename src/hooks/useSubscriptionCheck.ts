import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface SubscriptionStatus {
  expired: boolean;
  loading: boolean;
}

export function useSubscriptionCheck(userId: string | undefined): SubscriptionStatus {
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const checkExpiration = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('plan_name, subscription_expires_at')
          .eq('user_id', userId)
          .single();

        if (error || !data) {
          setLoading(false);
          return;
        }

        const plan = (data.plan_name || 'gratuito').toLowerCase().trim();
        const expiresAt = data.subscription_expires_at;

        // Free plan never expires
        if (plan === 'gratuito' || plan === 'bronze' || plan === 'basic') {
          setExpired(false);
          setLoading(false);
          return;
        }

        // If no expiration date set, consider it valid
        if (!expiresAt) {
          setExpired(false);
          setLoading(false);
          return;
        }

        const now = new Date();
        const expDate = new Date(expiresAt);

        if (now > expDate) {
          // Subscription expired — downgrade to Gratuito
          await supabase
            .from('profiles')
            .update({ plan_name: 'Gratuito', max_slots: 1 })
            .eq('user_id', userId);

          setExpired(true);
        } else {
          setExpired(false);
        }
      } catch (err) {
        console.error('Erro ao verificar assinatura:', err);
      } finally {
        setLoading(false);
      }
    };

    checkExpiration();

    // Re-check on window focus
    const onFocus = () => checkExpiration();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [userId]);

  return { expired, loading };
}
