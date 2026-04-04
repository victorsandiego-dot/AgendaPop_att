import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2, Users, Crown, AlertTriangle, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { getTeamMembers, getOwnerProfile, createTeamMember, removeTeamMember, type TeamMember } from "@/lib/team";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function TeamManagement() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [maxSlots, setMaxSlots] = useState(1);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [adding, setAdding] = useState(false);

  const loadTeamData = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setProfileError(null);

    const [loadedMembers, profile] = await Promise.all([
      getTeamMembers(user.id),
      getOwnerProfile(user.id),
    ]);

    setMembers(loadedMembers);

    if (profile) {
      setMaxSlots(profile.max_slots);
      setIsOwner(profile.role === 'owner');
    } else {
      setIsOwner(false);
      setProfileError('Não foi possível carregar seu perfil para validar o limite da equipe.');
    }

    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;

    void loadTeamData();

    const handleFocus = () => {
      void loadTeamData();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void loadTeamData();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authLoading, user, loadTeamData]);

  const canAdd = members.length < maxSlots;

  const handleAdd = async () => {
    if (!user || !email.trim() || !password.trim()) return;

    if (!canAdd) {
      toast({
        title: "Limite atingido",
        description: `Seu plano permite no máximo ${maxSlots} profissional(is). Faça upgrade para adicionar mais.`,
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({ title: "A senha deve ter no mínimo 6 caracteres", variant: "destructive" });
      return;
    }

    setAdding(true);
    try {
      const result = await createTeamMember(email.trim(), password, user.id);
      if (result.success) {
        await loadTeamData();
        setEmail("");
        setPassword("");
        toast({ title: "Profissional cadastrado com sucesso!" });
      } else {
        toast({ title: result.error || "Erro ao cadastrar", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao cadastrar profissional", variant: "destructive" });
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (memberUserId: string, memberName: string) => {
    try {
      await removeTeamMember(memberUserId);
      await loadTeamData();
      toast({ title: `${memberName || 'Membro'} removido da equipe` });
    } catch {
      toast({ title: "Erro ao remover profissional", variant: "destructive" });
    }
  };

  if (loading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Users className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-bold text-foreground">Gerenciar Equipe</h1>
        </div>
        <div className="mx-auto max-w-lg p-4">
          <div className="space-y-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">{profileError}</p>
                <p className="text-xs text-muted-foreground">Se houver erro de RLS em profiles, a página não consegue validar o seu max_slots.</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => void loadTeamData()}>
              Recarregar dados
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Users className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-bold text-foreground">Gerenciar Equipe</h1>
        </div>
        <div className="mx-auto max-w-lg p-4">
          <div className="space-y-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-destructive" />
            <p className="text-sm font-semibold text-foreground">Acesso restrito</p>
            <p className="text-xs text-muted-foreground">Apenas o proprietário da conta pode gerenciar a equipe.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Users className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold text-foreground">Gerenciar Equipe</h1>
      </div>

      <div className="mx-auto max-w-lg space-y-6 p-4">
        <div className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Crown className="h-4 w-4 text-primary" />
            Profissionais cadastrados
          </div>
          <span className="text-sm font-bold text-primary">
            {members.length} / {maxSlots}
          </span>
        </div>

        {!canAdd && (
          <div className="flex items-start gap-3 rounded-2xl border border-primary bg-gradient-to-r from-primary/10 to-primary/5 p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="space-y-2">
              <p className="text-sm font-bold text-primary">
                Limite de profissionais atingido para o seu plano atual
              </p>
              <p className="text-xs text-muted-foreground">
                Seu plano permite no máximo {maxSlots} profissional(is). Faça upgrade para adicionar mais membros à sua equipe.
              </p>
              <Button
                size="sm"
                onClick={() => navigate("/assinatura")}
                className="bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Crown className="mr-1.5 h-3.5 w-3.5" />
                Fazer Upgrade de Plano
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-4 rounded-2xl bg-card p-5 shadow-card">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Plus className="h-4 w-4 text-primary" />
            Cadastrar Profissional
          </h2>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">E-mail</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="email"
                placeholder="email@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-border bg-background pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Senha</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border-border bg-background pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            onClick={handleAdd}
            disabled={!email.trim() || !password.trim() || adding || !canAdd}
            className="w-full gradient-primary"
          >
            {adding ? "Cadastrando..." : "Cadastrar Profissional"}
          </Button>
        </div>

        <div className="space-y-3 rounded-2xl bg-card p-5 shadow-card">
          <h2 className="text-sm font-semibold text-foreground">
            Profissionais ({members.length})
          </h2>

          {members.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Nenhum profissional cadastrado ainda.
            </p>
          ) : (
            members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {member.business_name || 'Sem nome'}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email || member.user_id}
                  </p>
                  <span className="inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                    {member.role}
                  </span>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="shrink-0 text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remover profissional?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja remover {member.business_name || 'este membro'} da equipe?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleRemove(member.user_id, member.business_name)}>
                        Remover
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
