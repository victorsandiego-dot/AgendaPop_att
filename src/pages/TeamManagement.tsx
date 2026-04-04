import { useState, useEffect } from "react";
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
  const { user } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [maxSlots, setMaxSlots] = useState(1);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([getTeamMembers(user.id), getOwnerProfile(user.id)]).then(([m, profile]) => {
      setMembers(m);
      if (profile) {
        setMaxSlots(profile.max_slots);
        setIsOwner(profile.role === 'owner');
      }
      setLoading(false);
    });
  }, [user]);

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
        // Refresh list
        const updated = await getTeamMembers(user.id);
        setMembers(updated);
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
      setMembers((prev) => prev.filter((m) => m.user_id !== memberUserId));
      toast({ title: `${memberName || 'Membro'} removido da equipe` });
    } catch {
      toast({ title: "Erro ao remover profissional", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Users className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-bold text-foreground">Gerenciar Equipe</h1>
        </div>
        <div className="max-w-lg mx-auto p-4">
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-2">
            <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
            <p className="text-sm font-semibold text-foreground">Acesso restrito</p>
            <p className="text-xs text-muted-foreground">Apenas o proprietário da conta pode gerenciar a equipe.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Users className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold text-foreground">Gerenciar Equipe</h1>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-6">
        {/* Slot counter */}
        <div className="rounded-2xl bg-card p-4 shadow-card flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Crown className="h-4 w-4 text-primary" />
            Profissionais cadastrados
          </div>
          <span className="text-sm font-bold text-primary">
            {members.length} / {maxSlots}
          </span>
        </div>

        {/* Upgrade banner */}
        {!canAdd && (
          <div className="rounded-2xl border border-primary bg-gradient-to-r from-primary/10 to-primary/5 p-5 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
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
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
              >
                <Crown className="h-3.5 w-3.5 mr-1.5" />
                Fazer Upgrade de Plano
              </Button>
            </div>
          </div>
        )}

        {/* Add form */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" />
            Cadastrar Profissional
          </h2>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">E-mail</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="email"
                placeholder="email@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background border-border pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Senha</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background border-border pl-10 pr-10"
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

        {/* Members list */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            Profissionais ({members.length})
          </h2>

          {members.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              Nenhum profissional cadastrado ainda.
            </p>
          ) : (
            members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-border px-4 py-3 bg-background"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {m.business_name || 'Sem nome'}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {m.email || m.user_id}
                  </p>
                  <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                    {m.role}
                  </span>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-destructive shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remover profissional?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja remover {m.business_name || 'este membro'} da equipe?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleRemove(m.user_id, m.business_name)}>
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
