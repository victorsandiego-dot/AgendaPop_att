import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Crown, PartyPopper, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<'polling' | 'activated' | 'timeout'>('polling');
  const [activatedPlan, setActivatedPlan] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const attemptRef = useRef(0);

  useEffect(() => {
    if (authLoading || !user) return;

    // Get user's current plan to compare
    let initialPlan: string | null = null;

    const fetchInitial = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('plan_name')
        .eq('user_id', user.id)
        .maybeSingle();
      initialPlan = data?.plan_name || 'Gratuito';
    };

    const poll = async () => {
      attemptRef.current += 1;

      const { data } = await supabase
        .from('profiles')
        .select('plan_name, subscription_expires_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (data?.plan_name && data.plan_name !== initialPlan && data.plan_name !== 'Gratuito') {
        // Plan changed via webhook!
        setActivatedPlan(data.plan_name);
        setExpiresAt(data.subscription_expires_at);
        setStatus('activated');
        if (pollRef.current) clearInterval(pollRef.current);
        return;
      }

      // Timeout after 60 attempts (~2min)
      if (attemptRef.current >= 60) {
        setStatus('timeout');
        if (pollRef.current) clearInterval(pollRef.current);
      }
    };

    fetchInitial().then(() => {
      // Start polling every 2 seconds
      poll();
      pollRef.current = setInterval(poll, 2000);
    });

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [authLoading, user]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-6">

        {status === 'polling' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Pagamento em processamento...</h1>
            <p className="text-sm text-muted-foreground">
              Estamos confirmando seu pagamento com o Mercado Pago. Isso pode levar alguns segundos.
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/60">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              Aguardando confirmação do webhook
            </div>
          </div>
        )}

        {status === 'activated' && (
          <>
            <div
              className="mx-auto flex h-24 w-24 items-center justify-center rounded-full"
              style={{ background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)' }}
            >
              <PartyPopper className="h-12 w-12 text-black" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">Parabéns! 🎉</h1>
              <p className="text-base text-muted-foreground">
                Seu plano <span className="font-bold" style={{ color: '#FCF6BA' }}>{activatedPlan}</span> foi ativado por 30 dias!
              </p>
            </div>

            <div
              className="rounded-2xl p-5 space-y-3 border"
              style={{
                background: 'linear-gradient(135deg, rgba(191,149,63,0.1), rgba(170,119,28,0.05))',
                borderColor: '#BF953F',
              }}
            >
              <div className="flex items-center justify-center gap-2">
                <Crown className="h-6 w-6" style={{ color: '#BF953F' }} />
                <span className="text-lg font-bold" style={{ color: '#FCF6BA' }}>
                  Plano {activatedPlan}
                </span>
              </div>
              {expiresAt && (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Válido até {new Date(expiresAt).toLocaleDateString('pt-BR')}
                </div>
              )}
            </div>

            <Button
              onClick={() => navigate('/')}
              className="w-full h-12 text-base font-bold"
              style={{ background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)', color: '#000' }}
            >
              <Crown className="h-5 w-5 mr-2" />
              Ir para o Painel
            </Button>
          </>
        )}

        {status === 'timeout' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <span className="text-4xl">⏳</span>
            </div>
            <h1 className="text-xl font-bold text-foreground">Processamento demorado</h1>
            <p className="text-sm text-muted-foreground">
              Seu pagamento ainda está sendo processado pelo Mercado Pago. O plano será ativado automaticamente assim que for confirmado.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => navigate('/assinatura')} className="flex-1">
                Ver Planos
              </Button>
              <Button onClick={() => navigate('/')} className="flex-1 gradient-primary">
                Ir para o Painel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
