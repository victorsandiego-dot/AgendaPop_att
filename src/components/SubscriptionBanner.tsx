import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptionCheck } from '@/hooks/useSubscriptionCheck';
import { Crown, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export function SubscriptionBanner() {
  const { user } = useAuth();
  const { expired, loading } = useSubscriptionCheck(user?.id);
  const navigate = useNavigate();

  if (loading || !expired) return null;

  return (
    <div className="mx-auto max-w-lg px-4 mb-3">
      <div
        className="rounded-xl p-4 space-y-2 text-center border"
        style={{
          background: 'linear-gradient(135deg, rgba(191,149,63,0.15), rgba(170,119,28,0.1))',
          borderColor: '#BF953F',
        }}
      >
        <div className="flex items-center justify-center gap-2">
          <AlertTriangle className="h-5 w-5" style={{ color: '#BF953F' }} />
          <p className="text-sm font-bold" style={{ color: '#FCF6BA' }}>
            Assinatura Expirada
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Sua assinatura expirou. Renove para continuar usando os recursos Premium.
        </p>
        <Button
          size="sm"
          onClick={() => navigate('/assinatura')}
          className="text-xs font-bold"
          style={{
            background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)',
            color: '#000',
          }}
        >
          <Crown className="h-3.5 w-3.5 mr-1" />
          Renovar Plano
        </Button>
      </div>
    </div>
  );
}
