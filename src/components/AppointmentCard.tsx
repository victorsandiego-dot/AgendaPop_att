import { Clock, User, Scissors, MessageCircle, Sparkles } from "lucide-react";
import { type Appointment, generateWhatsAppLink, openWhatsAppLink, markAsSeen } from "@/lib/appointments";
import { isFreePlan } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface AppointmentCardProps {
  appointment: Appointment;
  onUpdate: () => void;
  plan: string;
  businessName?: string;
}

export function AppointmentCard({ appointment, onUpdate, plan, businessName }: AppointmentCardProps) {
  const whatsAppUrl = generateWhatsAppLink(appointment, businessName);
  const { toast } = useToast();
  const freePlan = isFreePlan(plan);

  const handleMarkSeen = async () => {
    await markAsSeen(appointment.id);
    onUpdate();
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (freePlan) return;
    window.open(whatsAppUrl, "_blank", "noreferrer");
    toast({
      title: "Lembrete enviado!",
      description: "O WhatsApp será aberto em uma nova aba.",
    });
  };

  return (
    <div
      className={cn(
        "relative rounded-xl p-4 transition-all shadow-card bg-card",
        appointment.isNew && "ring-2 ring-primary/30"
      )}
    >
      {appointment.isNew && (
        <button
          onClick={(e) => { e.stopPropagation(); handleMarkSeen(); }}
          className="absolute -top-2 -right-2 flex items-center gap-1 rounded-full gradient-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground shadow-md hover:scale-105 transition-transform"
        >
          <Sparkles className="h-3 w-3" />
          Novo
        </button>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <User className="h-4 w-4 text-primary" />
            {appointment.clientName}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {appointment.time}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Scissors className="h-3.5 w-3.5" />
            {appointment.service}
          </div>
        </div>

        {!freePlan && (
          <button
            onClick={handleWhatsAppClick}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium bg-success hover:bg-success/90 text-success-foreground shadow-sm transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Lembrete</span>
          </button>
        )}
      </div>
    </div>
  );
}
