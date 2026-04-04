import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Crown, Gem, Award, Shield, Star, CreditCard, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PLANS, type PlanType } from "@/lib/plans";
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

const PLAN_LINKS: Record<Exclude<PlanType, "gratuito">, string> = {
  prata: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=aae002d50bd540a3b421b2503ff3d183',
  ouro: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=14c4d182399b45deb31476cefa35e335',
  diamante: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=cf30a47802b54422b812a59807c51c05',
  platina: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=ba164f133d3241d3b68ace5a044dbd1c',
};

function normalizePlanName(value: string | null | undefined): PlanType | null {
  if (!value) return null;

  const normalized = value.toLowerCase().trim();

  if (normalized === "bronze" || normalized === "basic") return "gratuito";
  if (["gratuito", "prata", "ouro", "diamante", "platina"].includes(normalized)) {
    return normalized as PlanType;
  }

  return null;
}

export default function Subscription() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const [profilePlanName, setProfilePlanName] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);

  const loadProfilePlan = useCallback(async (shouldRetry = true) => {
    setProfileLoading(true);
    setProfileError(null);

    const { data: authData, error: authError } = await supabase.auth.getUser();
    const authUser = authData.user;

    if (authError || !authUser) {
      setProfilePlanName(null);
      setProfileError("Não foi possível identificar o usuário logado.");
      setProfileLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('plan_name')
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (error) {
      console.error('Erro ao carregar plan_name:', error);
      setProfilePlanName(null);
      setProfileError(
        error.code === '42P17'
          ? 'Não foi possível ler seu perfil por causa de uma policy recursiva em profiles.'
          : 'Não foi possível carregar seu plano atual.'
      );
      setProfileLoading(false);
      return;
    }

    if (!data?.plan_name) {
      if (shouldRetry) {
        window.setTimeout(() => {
          void loadProfilePlan(false);
        }, 600);
        return;
      }

      setProfilePlanName(null);
      setProfileError('Seu perfil foi encontrado, mas o campo plan_name está vazio.');
      setProfileLoading(false);
      return;
    }

    setProfilePlanName(data.plan_name);
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadProfilePlan();
  }, [authLoading, user, loadProfilePlan]);

  useEffect(() => {
    if (!user) return;

    const handleFocus = () => {
      void loadProfilePlan(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void loadProfilePlan(false);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, loadProfilePlan]);

  const currentPlan = useMemo(() => normalizePlanName(profilePlanName), [profilePlanName]);
  const planOrder: PlanType[] = ['gratuito', 'prata', 'ouro', 'diamante', 'platina'];
  const currentIndex = currentPlan ? planOrder.indexOf(currentPlan) : -1;

  const handleCheckout = async (plan: PlanType) => {
    if (!user) return;

    if (plan === 'gratuito') {
      setLoadingPlan(plan);
      const { error } = await supabase
        .from('profiles')
        .update({ plan_name: 'Gratuito' })
        .eq('user_id', user.id);

      setLoadingPlan(null);

      if (error) {
        toast({ title: 'Erro ao alterar plano', description: error.message, variant: 'destructive' });
        return;
      }

      setProfilePlanName('Gratuito');
      toast({ title: "Plano alterado", description: "Você voltou para o plano gratuito." });
      navigate('/');
      return;
    }

    const link = PLAN_LINKS[plan as Exclude<PlanType, "gratuito">];
    if (link) {
      // After payment, Mercado Pago redirects back with payment info
      const successUrl = `${window.location.origin}/pagamento-sucesso?plan=${plan}`;
      const separator = link.includes('?') ? '&' : '?';
      const fullLink = `${link}${separator}back_url=${encodeURIComponent(successUrl)}`;
      window.open(fullLink, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-primary px-4 pb-6 pt-5">
        <div className="mx-auto max-w-lg">
          <button
            onClick={() => navigate("/")}
            className="mb-2 flex items-center gap-1 text-sm text-primary-foreground/70 transition-colors hover:text-primary-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <h1 className="text-xl font-bold text-primary-foreground">Assinatura</h1>
          <p className="mt-0.5 text-xs text-primary-foreground/60">Escolha o plano ideal para o seu negócio</p>
        </div>
      </header>

      <main className="mx-auto -mt-3 max-w-lg space-y-4 px-4 pb-8">
        <div className="flex items-center gap-2 rounded-xl bg-card p-3 text-xs text-muted-foreground shadow-card">
          <CreditCard className="h-4 w-4 shrink-0 text-primary" />
          Pagamento via Mercado Pago: Pix, Cartão de Crédito ou Boleto
        </div>

        {profileLoading && (
          <div className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground shadow-card">
            Carregando seu plano atual...
          </div>
        )}

        {profileError && !profileLoading && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 shadow-card">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <div className="space-y-3">
                <p className="text-sm font-semibold text-foreground">{profileError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadProfilePlan(false)}>
                  Recarregar plano
                </Button>
              </div>
            </div>
          </div>
        )}

        {PLANS.map((plan) => {
          const Icon = PLAN_ICONS[plan.id];
          const profilePlanLabel = profilePlanName?.toLowerCase().trim() ?? null;
          const isCurrent = profilePlanLabel === plan.name.toLowerCase();
          const isLoading = loadingPlan === plan.id;
          const planIndex = planOrder.indexOf(plan.id);
          const isDowngrade = currentIndex >= 0 && planIndex < currentIndex;

          return (
            <div
              key={plan.id}
              className={cn(
                "relative rounded-2xl bg-card p-5 shadow-card transition-all",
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
                <div
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-xl",
                    isCurrent ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
                  )}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-base font-bold text-foreground">{plan.name}</h3>
                    <span className="text-xs text-muted-foreground">({plan.subtitle})</span>
                  </div>
                  <p className="mt-0.5 text-lg font-bold text-primary">{plan.price}</p>
                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="h-3.5 w-3.5 shrink-0 text-success" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  {!isCurrent && (
                    <Button
                      onClick={() => handleCheckout(plan.id)}
                      disabled={isLoading || profileLoading}
                      className={cn(
                        "mt-4 w-full text-sm font-semibold",
                        plan.highlight ? "gradient-primary" : ""
                      )}
                      variant={plan.highlight ? "default" : "outline"}
                      size="sm"
                    >
                      {isLoading ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-current" />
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
