import { useState, useCallback } from "react";
import { format, addWeeks, subWeeks } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAppointments, type Appointment } from "@/lib/appointments";
import { WeeklyCalendar } from "@/components/WeeklyCalendar";
import { AppointmentCard } from "@/components/AppointmentCard";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>(getAppointments);
  const navigate = useNavigate();

  const reload = useCallback(() => setAppointments(getAppointments()), []);

  const dayAppointments = appointments
    .filter((a) => a.date === format(selectedDate, "yyyy-MM-dd"))
    .sort((a, b) => a.time.localeCompare(b.time));

  const newCount = appointments.filter((a) => a.isNew).length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary px-4 pb-8 pt-6">
        <div className="mx-auto max-w-lg">
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="text-primary-foreground/70 text-sm font-medium">Painel do Profissional</p>
              <h1 className="text-xl font-bold text-primary-foreground flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Agenda Inteligente
              </h1>
            </div>
            {newCount > 0 && (
              <span className="rounded-full bg-primary-foreground/20 px-3 py-1 text-xs font-bold text-primary-foreground">
                {newCount} novo{newCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 -mt-4 space-y-5 pb-24">
        {/* Calendar Card */}
        <div className="rounded-2xl bg-card p-4 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <button onClick={() => setSelectedDate((d) => subWeeks(d, 1))}>
              <ChevronLeft className="h-5 w-5 text-muted-foreground" />
            </button>
            <h2 className="text-sm font-semibold text-foreground capitalize">
              {format(selectedDate, "MMMM yyyy", { locale: ptBR })}
            </h2>
            <button onClick={() => setSelectedDate((d) => addWeeks(d, 1))}>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
          <WeeklyCalendar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            appointments={appointments}
          />
        </div>

        {/* Day appointments */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Agendamentos — {format(selectedDate, "dd/MM", { locale: ptBR })}
            </h3>
            <span className="text-xs text-muted-foreground font-medium">
              {dayAppointments.length} agendamento{dayAppointments.length !== 1 ? "s" : ""}
            </span>
          </div>

          {dayAppointments.length === 0 ? (
            <div className="rounded-xl bg-card p-8 text-center shadow-card">
              <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">Nenhum agendamento neste dia</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dayAppointments.map((appt) => (
                <AppointmentCard key={appt.id} appointment={appt} onUpdate={reload} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* FAB */}
      <div className="fixed bottom-6 right-6">
        <Button
          size="lg"
          onClick={() => navigate("/agendar")}
          className="h-14 w-14 rounded-full gradient-primary shadow-lg hover:shadow-xl transition-all p-0"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>
    </div>
  );
}
