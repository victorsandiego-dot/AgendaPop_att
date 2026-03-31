import { X, User, Phone, CalendarDays, Clock, MessageCircle } from "lucide-react";
import { type Appointment, formatDateBR } from "@/lib/appointments";
import { useToast } from "@/hooks/use-toast";

interface Props {
  client: { name: string; phone: string; count: number };
  appointments: Appointment[];
  open: boolean;
  onClose: () => void;
  businessName?: string;
}

export function ClientDetailModal({ client, appointments, open, onClose, businessName }: Props) {
  const { toast } = useToast();
  if (!open) return null;

  const handleWhatsApp = () => {
    const phone = client.phone.replace(/\D/g, '');
    if (!phone) {
      toast({ title: "Sem telefone", description: "Este cliente não tem telefone cadastrado.", variant: "destructive" });
      return;
    }
    const text = encodeURIComponent(`Olá ${client.name}, aqui é da ${businessName || 'nossa empresa'}. Como podemos ajudar?`);
    window.open(`https://wa.me/55${phone}?text=${text}`, "_blank", "noopener,noreferrer");
    toast({ title: "WhatsApp aberto!", description: "O link será aberto em uma nova aba." });
  };

  const clientAppointments = appointments
    .filter((a) => a.clientPhone.replace(/\D/g, "") === client.phone.replace(/\D/g, ""))
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm max-h-[80vh] rounded-2xl bg-card shadow-card-hover animate-in fade-in zoom-in-95 flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 className="text-base font-bold text-foreground">Detalhes do Cliente</h2>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-secondary transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="px-5 space-y-3 pb-3">
          <div className="flex items-center gap-3 text-sm">
            <User className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">{client.name}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Phone className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">{client.phone}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">{client.count} agendamento{client.count !== 1 ? "s" : ""}</span>
          </div>
          <button
            onClick={handleWhatsApp}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-white transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Enviar WhatsApp
          </button>
        </div>

        <div className="px-5 pb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Histórico</h3>
        </div>

        <div className="overflow-y-auto px-5 pb-5 space-y-2 flex-1">
          {clientAppointments.map((a) => (
            <div key={a.id} className="rounded-xl bg-secondary p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">{a.service}</span>
                <span className="text-xs text-muted-foreground">{formatDateBR(a.date)}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {a.time}
              </div>
            </div>
          ))}
          {clientAppointments.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum agendamento encontrado</p>
          )}
        </div>
      </div>
    </div>
  );
}
