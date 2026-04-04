import { useState, useEffect } from "react";
import { ArrowLeft, Plus, Trash2, Users, Crown, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { getTeamMembers, getMaxSlots, addTeamMember, removeTeamMember, type TeamMember } from "@/lib/team";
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
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([getTeamMembers(user.id), getMaxSlots(user.id)]).then(([m, s]) => {
      setMembers(m);
      setMaxSlots(s);
      setLoading(false);
    });
  }, [user]);

  const canAdd = members.length < maxSlots;

  const handleAdd = async () => {
    if (!user || !newName.trim()) return;

    if (!canAdd) {
      toast({
        title: "Limite atingido",
        description: `Seu plano permite no máximo ${maxSlots} membro(s). Faça upgrade para adicionar mais.`,
        variant: "destructive",
      });
      return;
    }

    setAdding(true);
    try {
      const member = await addTeamMember(user.id, {
        name: newName.trim(),
        phone: newPhone.trim() || undefined,
        email: newEmail.trim() || undefined,
      });
      if (member) {
        setMembers((prev) => [...prev, member]);
        setNewName("");
        setNewPhone("");
        setNewEmail("");
        toast({ title: "Membro adicionado!" });
      }
    } catch {
      toast({ title: "Erro ao adicionar membro", variant: "destructive" });
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeTeamMember(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
      toast({ title: "Membro removido" });
    } catch {
      toast({ title: "Erro ao remover membro", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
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
            Slots utilizados
          </div>
          <span className="text-sm font-bold text-primary">
            {members.length} / {maxSlots}
          </span>
        </div>

        {/* Upgrade banner */}
        {!canAdd && (
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">
                Limite de membros atingido
              </p>
              <p className="text-xs text-muted-foreground">
                Seu plano atual permite {maxSlots} membro(s). Faça upgrade para adicionar mais membros à sua equipe.
              </p>
              <Button
                size="sm"
                onClick={() => navigate("/assinatura")}
                className="gradient-primary text-sm"
              >
                <Crown className="h-3.5 w-3.5 mr-1" />
                Fazer Upgrade
              </Button>
            </div>
          </div>
        )}

        {/* Add form */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" />
            Adicionar Membro
          </h2>

          <Input
            placeholder="Nome do membro *"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="bg-background border-border"
          />
          <Input
            placeholder="Telefone (opcional)"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            className="bg-background border-border"
          />
          <Input
            placeholder="E-mail (opcional)"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="bg-background border-border"
          />

          <Button
            onClick={handleAdd}
            disabled={!newName.trim() || adding || !canAdd}
            className="w-full gradient-primary"
          >
            {adding ? "Adicionando..." : "Adicionar à Equipe"}
          </Button>
        </div>

        {/* Members list */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            Membros ({members.length})
          </h2>

          {members.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              Nenhum membro na equipe ainda.
            </p>
          ) : (
            members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-border px-4 py-3 bg-background"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{m.name}</p>
                  {m.phone && (
                    <p className="text-xs text-muted-foreground">{m.phone}</p>
                  )}
                  {m.email && (
                    <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                  )}
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-destructive shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remover membro?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja remover {m.name} da equipe?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleRemove(m.id)}>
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
