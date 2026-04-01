import { User, Phone, Scissors, CalendarDays, Clock, FileText, MessageCircle, Pencil, Trash2, X } from "lucide-react";
import { type Appointment, generateWhatsAppLink, openWhatsAppLink, formatDateBR } from "@/lib/appointments";
import { isFreePlan } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PremiumLock } from "@/components/PremiumLock";

interface Props {
  appointment: Appointment;
  open: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  onEdit: (appointment: Appointment) => void;
  plan: string;
  businessName?: string;
}

export function AppointmentDetailModal({ appointment, open, onClose, onDelete, onEdit, plan, businessName }: Props) {
  const { toast } = useToast();
  const freePlan = isFreePlan(plan);

  if (!open) return null;

  const handleWhatsApp = () => {
    if (freePlan) return;
    const url = generateWhatsAppLink(appointment, businessName);
    if (!url) {
      toast({ title: "Sem telefone", description: "Este cliente não tem telefone cadastrado.", variant: "destructive" });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    toast({ title: "WhatsApp aberto!", description: "O link será aberto em uma nova aba." });
  };

  const handleDelete = () => {
    onDelete(appointment.id);
    onClose();
    toast({ title: "Agendamento cancelado", description: "O agendamento foi removido." });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-card-hover space-y-4 animate-in fade-in zoom-in-95" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Detalhes do Agendamento</h2>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-secondary transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <User className="h-4 w-4 text-primary shrink-0" />
            <span className="text-foreground font-medium">{appointment.clientName}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Phone className="h-4 w-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{appointment.clientPhone}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Scissors className="h-4 w-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{appointment.service}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <CalendarDays className="h-4 w-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{formatDateBR(appointment.date)}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Clock className="h-4 w-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{appointment.time}</span>
          </div>
          {appointment.extraField && (
            <div className="flex items-center gap-3 text-sm">
              <FileText className="h-4 w-4 text-primary shrink-0" />
              <span className="text-muted-foreground">{appointment.extraField}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={() => onEdit(appointment)}>
            <Pencil className="h-4 w-4" />
            Editar agendamento
          </Button>

          {freePlan ? (
            <PremiumLock label="Enviar WhatsApp" />
          ) : (
            <Button size="sm" className="w-full justify-start gap-2 bg-success hover:bg-success/90 text-success-foreground" onClick={handleWhatsApp}>
              <MessageCircle className="h-4 w-4" />
              Enviar mensagem WhatsApp
            </Button>
          )}

          <Button variant="destructive" size="sm" className="w-full justify-start gap-2" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Cancelar agendamento
          </Button>
        </div>
      </div>
    </div>
  );
}
