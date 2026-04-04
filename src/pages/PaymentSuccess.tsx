import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Crown, Gem, Star, PartyPopper, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

const PLAN_MAP: Record<string, { name: string; display: string; max_slots: number; icon: typeof Crown }> = {
  prata:    { name: 'Prata',    display: 'Prata',    max_slots: 1, icon: Star },
  ouro:     { name: 'Ouro',     display: 'Ouro',     max_slots: 3, icon: Crown },
  diamante: { name: 'Diamante', display: 'Diamante', max_slots: 8, icon: Gem },
  platina:  { name: 'Platina',  display: 'Platina',  max_slots: 99, icon: Star },
};

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [activatedPlan, setActivatedPlan] = useState<string | null>(null);

  const planParam = searchParams.get('plan')?.toLowerCase().trim() || '';
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id') || '';

  useEffect(() => {
    if (authLoading || !user) return;

    const planInfo = PLAN_MAP[planParam];
    if (!planInfo) {
      setStatus('error');
      return;
    }

    const activatePlan = async () => {
      try {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

        const { error } = await supabase
          .from('profiles')
          .update({
            plan_name: planInfo.name,
            max_slots: planInfo.max_slots,
            subscription_expires_at: expiresAt.toISOString(),
          })
          .eq('user_id', user.id);

        if (error) {
          console.error('Erro ao ativar plano:', error);
          setStatus('error');
          return;
        }

        // Log payment if payment_id exists
        if (paymentId) {
          await supabase.from('payments').insert({
            user_id: user.id,
            payment_id: paymentId,
            plan_name: planInfo.name,
            status: 'approved',
            amount: 0,
            created_at: new Date().toISOString(),
          }).then(({ error: payErr }) => {
            if (payErr) console.warn('Erro ao registrar pagamento:', payErr);
          });
        }

        setActivatedPlan(planInfo.display);
        setStatus('success');
      } catch (err) {
        console.error('Erro inesperado:', err);
        setStatus('error');
      }
    };

    activatePlan();
  }, [authLoading, user, planParam, paymentId]);

  const PlanIcon = PLAN_MAP[planParam]?.icon || Crown;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-6">
        {status === 'loading' && (
          <div className="space-y-4">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Ativando seu plano...</p>
          </div>
        )}

        {status === 'success' && (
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
                <PlanIcon className="h-6 w-6" style={{ color: '#BF953F' }} />
                <span className="text-lg font-bold" style={{ color: '#FCF6BA' }}>
                  Plano {activatedPlan}
                </span>
              </div>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-success" />
                Válido até {new Date(Date.now() + 30 * 86400000).toLocaleDateString('pt-BR')}
              </div>
              {paymentId && (
                <p className="text-[10px] text-muted-foreground/60">
                  ID do pagamento: {paymentId}
                </p>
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

        {status === 'error' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
              <span className="text-4xl">⚠️</span>
            </div>
            <h1 className="text-xl font-bold text-foreground">Ops, algo deu errado</h1>
            <p className="text-sm text-muted-foreground">
              Não foi possível ativar seu plano automaticamente. Entre em contato com o suporte.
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
