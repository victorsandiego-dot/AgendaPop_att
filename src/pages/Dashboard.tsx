import { useState, useCallback } from "react";
import { format, addWeeks, subWeeks } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Users, TrendingUp, BarChart3, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAppointments, getUniqueClients, getRevenueSummary, type Appointment } from "@/lib/appointments";
import { getSelectedBranch, getBranchConfig } from "@/lib/branches";
import { WeeklyCalendar } from "@/components/WeeklyCalendar";
import { AppointmentCard } from "@/components/AppointmentCard";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>(getAppointments);
  const [activeTab, setActiveTab] = useState<"agenda" | "clientes" | "resumo">("agenda");
  const navigate = useNavigate();

  const branch = getSelectedBranch();
  const branchConfig = branch ? getBranchConfig(branch) : null;
  const BranchIcon = branchConfig?.icon;

  const reload = useCallback(() => setAppointments(getAppointments()), []);

  const dayAppointments = appointments
    .filter((a) => a.date === format(selectedDate, "yyyy-MM-dd"))
    .sort((a, b) => a.time.localeCompare(b.time));

  const newCount = appointments.filter((a) => a.isNew).length;
  const clients = getUniqueClients();
  const revenue = getRevenueSummary();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary px-4 pb-8 pt-6">
        <div className="mx-auto max-w-lg">
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="text-primary-foreground/70 text-sm font-medium flex items-center gap-1.5">
                {BranchIcon && <BranchIcon className="h-3.5 w-3.5" />}
                {branchConfig?.label || "Painel do Profissional"}
              </p>
              <h1 className="text-xl font-bold text-primary-foreground flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Agenda Inteligente
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {newCount > 0 && (
                <span className="rounded-full bg-primary-foreground/20 px-3 py-1 text-xs font-bold text-primary-foreground">
                  {newCount} novo{newCount > 1 ? "s" : ""}
                </span>
              )}
              <button
                onClick={() => navigate("/configuracoes")}
                className="rounded-full bg-primary-foreground/20 p-2 hover:bg-primary-foreground/30 transition-colors"
              >
                <Settings className="h-4 w-4 text-primary-foreground" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="mx-auto max-w-lg px-4 -mt-4">
        <div className="flex rounded-xl bg-card shadow-card p-1 gap-1 mb-4">
          {([
            { key: "agenda" as const, label: "Agenda", icon: CalendarDays },
            { key: "clientes" as const, label: "Clientes", icon: Users },
            { key: "resumo" as const, label: "Resumo", icon: BarChart3 },
          ]).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-all ${
                activeTab === key
                  ? "gradient-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-lg px-4 space-y-5 pb-24">
        {activeTab === "agenda" && (
          <>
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
          </>
        )}

        {activeTab === "clientes" && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Lista de Clientes</h3>
            {clients.length === 0 ? (
              <div className="rounded-xl bg-card p-8 text-center shadow-card">
                <Users className="mx-auto h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum cliente registrado ainda</p>
              </div>
            ) : (
              clients.map((c, i) => (
                <div key={i} className="rounded-xl bg-card p-4 shadow-card flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.phone}</p>
                  </div>
                  <span className="text-xs font-medium bg-accent text-accent-foreground px-2.5 py-1 rounded-full">
                    {c.count} agendamento{c.count !== 1 ? "s" : ""}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "resumo" && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Resumo de Faturamento</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Hoje", value: revenue.todayCount, sub: "agendamentos" },
                { label: "Este Mês", value: revenue.monthCount, sub: "agendamentos" },
                { label: "Total Geral", value: revenue.totalCount, sub: "agendamentos" },
                { label: "Clientes", value: clients.length, sub: "únicos" },
              ].map((item, i) => (
                <div key={i} className="rounded-xl bg-card p-4 shadow-card text-center">
                  <p className="text-2xl font-bold text-primary">{item.value}</p>
                  <p className="text-xs font-semibold text-foreground mt-1">{item.label}</p>
                  <p className="text-[10px] text-muted-foreground">{item.sub}</p>
                </div>
              ))}
            </div>
            {(revenue.todayRevenue > 0 || revenue.monthRevenue > 0) && (
              <div className="rounded-xl bg-card p-4 shadow-card space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <TrendingUp className="h-4 w-4 text-success" />
                  Receita
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Hoje</span>
                  <span className="font-semibold text-foreground">
                    R$ {revenue.todayRevenue.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Este mês</span>
                  <span className="font-semibold text-foreground">
                    R$ {revenue.monthRevenue.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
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
