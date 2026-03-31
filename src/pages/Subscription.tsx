import { useState, useEffect } from "react";
import { ArrowLeft, Check, Crown, Gem, Award, Shield, Star, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PLANS, getPlanConfig, type PlanType } from "@/lib/plans";
import { getSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

const PLAN_ICONS: Record<PlanType, typeof Crown> = {
  gratuito: Shield,
  prata: Award,
  ouro: Crown,
  diamante: Gem,
  platina: Star,
};

export default function Subscription() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const userId = user?.id || '';
  const [currentPlan, setCurrentPlan] = useState<PlanType>('gratuito');
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);

  useEffect(() => {
    if (userId) {
      getSettings(userId).then((s) => {
        const plan = s.plan || 'gratuito';
        // Map old plan names
        const mapped = plan === 'bronze' || plan === 'basic' ? 'gratuito' : plan;
        setCurrentPlan(mapped as PlanType);
      });
    }
  }, [userId]);

  const handleCheckout = async (plan: PlanType) => {
    if (!userId) return;

    const planConfig = getPlanConfig(plan);
    if (plan === 'gratuito') {
      await supabase.from('profiles').update({ plan: 'gratuito' }).eq('user_id', userId);
      setCurrentPlan('gratuito');
      toast({ title: "Plano alterado", description: "Você voltou para o plano gratuito." });
      return;
    }

    setLoadingPlan(plan);

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: {
          plan_id: plan,
          plan_name: planConfig.name,
          price: planConfig.priceValue,
          user_id: userId,
          user_email: user?.email || '',
        },
      });

      if (error) throw error;

      if (data?.init_point) {
        window.location.href = data.init_point;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      toast({
        title: "Erro no checkout",
        description: "Não foi possível iniciar o pagamento. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoadingPlan(null);
    }
  };

  const planOrder: PlanType[] = ['gratuito', 'prata', 'ouro', 'diamante', 'platina'];
  const currentIndex = planOrder.indexOf(currentPlan);

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-primary px-4 pb-6 pt-5">
        <div className="mx-auto max-w-lg">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1 text-primary-foreground/70 text-sm mb-2 hover:text-primary-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <h1 className="text-xl font-bold text-primary-foreground">Assinatura</h1>
          <p className="text-primary-foreground/60 text-xs mt-0.5">Escolha o plano ideal para o seu negócio</p>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-4">
        <div className="rounded-xl bg-card p-3 shadow-card flex items-center gap-2 text-xs text-muted-foreground">
          <CreditCard className="h-4 w-4 text-primary shrink-0" />
          Pagamento via Mercado Pago: Pix, Cartão de Crédito ou Boleto
        </div>

        {PLANS.map((plan) => {
          const Icon = PLAN_ICONS[plan.id];
          const isCurrent = currentPlan === plan.id;
          const isLoading = loadingPlan === plan.id;
          const planIndex = planOrder.indexOf(plan.id);
          const isDowngrade = planIndex < currentIndex;

          return (
            <div
              key={plan.id}
              className={cn(
                "rounded-2xl bg-card p-5 shadow-card transition-all relative",
                plan.highlight && "ring-2 ring-primary",
                isCurrent && "ring-2 ring-success"
              )}
            >
              {plan.highlight && !isCurrent && (
                <span className="absolute -top-2.5 right-4 rounded-full gradient-primary px-3 py-0.5 text-[10px] font-bold text-primary-foreground">
                  Popular
                </span>
              )}
              {isCurrent && (
                <span className="absolute -top-2.5 right-4 rounded-full bg-success px-3 py-0.5 text-[10px] font-bold text-success-foreground">
                  Atual
                </span>
              )}

              <div className="flex items-start gap-4">
                <div className={cn(
                  "flex items-center justify-center w-12 h-12 rounded-xl",
                  isCurrent ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
                )}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-base font-bold text-foreground">{plan.name}</h3>
                    <span className="text-xs text-muted-foreground">({plan.subtitle})</span>
                  </div>
                  <p className="text-lg font-bold text-primary mt-0.5">{plan.price}</p>
                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="h-3.5 w-3.5 text-success shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {!isCurrent && (
                    <Button
                      onClick={() => handleCheckout(plan.id)}
                      disabled={isLoading}
                      className={cn(
                        "mt-4 w-full text-sm font-semibold",
                        plan.highlight ? "gradient-primary" : ""
                      )}
                      variant={plan.highlight ? "default" : "outline"}
                      size="sm"
                    >
                      {isLoading ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                      ) : plan.id === "gratuito" ? (
                        "Usar Grátis"
                      ) : isDowngrade ? (
                        "Fazer Downgrade"
                      ) : (
                        "Assinar Plano"
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
