import { useState, useEffect, useCallback } from "react";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, CalendarDays, Clock, User, Pencil, X, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useAuth } from "@/contexts/AuthContext";
import {
  getAgendamentosDoDia,
  cancelarAgendamento,
  type Agendamento,
} from "@/lib/agendamentos";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function AgendamentosView() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || "";

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelDialog, setCancelDialog] = useState<Agendamento | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadDay = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const data = await getAgendamentosDoDia(userId, selectedDate);
    setAgendamentos(data);
    setLoading(false);
  }, [userId, selectedDate]);

  useEffect(() => {
    loadDay();
  }, [loadDay]);

  const handleCancel = async () => {
    if (!cancelDialog) return;
    setCancelling(true);
    const ok = await cancelarAgendamento(cancelDialog.id);
    setCancelling(false);
    setCancelDialog(null);
    if (ok) {
      toast.success("Agendamento cancelado");
      loadDay();
    } else {
      toast.error("Erro ao cancelar");
    }
  };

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
          <h1 className="text-xl font-bold text-primary-foreground flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            Agenda
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-5">
        {/* Calendar */}
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(d) => d && setSelectedDate(d)}
            locale={ptBR}
            className="p-0 pointer-events-auto"
          />
        </div>

        {/* Day header */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            {format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </h2>
          <span className="text-xs text-muted-foreground font-medium">
            {agendamentos.length} agendamento
            {agendamentos.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : agendamentos.length === 0 ? (
          <div className="rounded-xl bg-card p-8 text-center shadow-card">
            <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground/40 mb-2" />
            <p className="text-sm text-muted-foreground">
              Nenhum agendamento neste dia
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {agendamentos.map((ag) => {
              const inicio = new Date(ag.data_hora_inicio);
              const fim = new Date(ag.data_hora_fim);
              const isCancelled = ag.status === "cancelado";

              return (
                <div
                  key={ag.id}
                  className={cn(
                    "rounded-xl bg-card p-4 shadow-card space-y-2 transition-opacity",
                    isCancelled && "opacity-50"
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        {ag.client_name}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(inicio, "HH:mm")} – {format(fim, "HH:mm")}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {ag.profissional_nome}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full">
                          {ag.service}
                        </span>
                        {isCancelled && (
                          <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded-full">
                            Cancelado
                          </span>
                        )}
                      </div>
                    </div>

                    {!isCancelled && (
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() =>
                            navigate(`/agendar?edit=${ag.id}`)
                          }
                          title="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setCancelDialog(ag)}
                          title="Cancelar"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {ag.client_phone && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {ag.client_phone}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Cancel confirmation dialog */}
      <Dialog
        open={!!cancelDialog}
        onOpenChange={(open) => !open && setCancelDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar Agendamento</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja cancelar o agendamento de{" "}
              <strong>{cancelDialog?.client_name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelDialog(null)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? "Cancelando..." : "Confirmar Cancelamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
