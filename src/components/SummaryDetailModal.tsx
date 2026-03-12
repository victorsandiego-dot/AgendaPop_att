import { X, CalendarDays, Clock, User } from "lucide-react";
import { type Appointment, formatDateBR } from "@/lib/appointments";

interface Props {
  title: string;
  appointments?: Appointment[];
  clients?: { name: string; phone: string; count: number }[];
  open: boolean;
  onClose: () => void;
}

export function SummaryDetailModal({ title, appointments, clients, open, onClose }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm max-h-[80vh] rounded-2xl bg-card shadow-card-hover animate-in fade-in zoom-in-95 flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-secondary transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-5 space-y-2 flex-1">
          {appointments && appointments.length > 0 && appointments.map((a) => (
            <div key={a.id} className="rounded-xl bg-secondary p-3 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-primary" />
                  <span className="text-sm font-medium text-foreground">{a.clientName}</span>
                </div>
                <span className="text-xs text-muted-foreground">{formatDateBR(a.date)}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{a.time}</span>
                <span>{a.service}</span>
              </div>
            </div>
          ))}
          {appointments && appointments.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum agendamento encontrado</p>
          )}

          {clients && clients.length > 0 && clients.map((c, i) => (
            <div key={i} className="rounded-xl bg-secondary p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.phone}</p>
                </div>
              </div>
              <span className="text-xs font-medium bg-accent text-accent-foreground px-2 py-0.5 rounded-full">
                {c.count}
              </span>
            </div>
          ))}
          {clients && clients.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum cliente encontrado</p>
          )}
        </div>
      </div>
    </div>
  );
}
