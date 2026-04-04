import { useState, useEffect, useCallback } from "react";
import { format, addWeeks, subWeeks } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus, Users, TrendingUp, BarChart3, Settings, Lock, Crown, CalendarDays, LogOut, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SubscriptionBanner } from "@/components/SubscriptionBanner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getAppointments, getUniqueClients, getRevenueSummary, deleteAppointment, type Appointment } from "@/lib/appointments";
import { getBranchConfig } from "@/lib/branches";
import { isFreePlan, hasReachedLimit, getPlanConfig, checkAppointmentLimit } from "@/lib/plans";
import { getSettings, type ProfessionalSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { WeeklyCalendar } from "@/components/WeeklyCalendar";
import { AppointmentCard } from "@/components/AppointmentCard";
import { AppointmentDetailModal } from "@/components/AppointmentDetailModal";
import { ClientDetailModal } from "@/components/ClientDetailModal";
import { SummaryDetailModal } from "@/components/SummaryDetailModal";
import { BottomNav } from "@/components/BottomNav";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";


export default function Dashboard() {
  const { user, signOut } = useAuth();
  const userId = user?.id || '';
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [settings, setSettings] = useState<ProfessionalSettings | null>(null);
  const [clients, setClients] = useState<{ name: string; phone: string; count: number }[]>([]);
  const [revenue, setRevenue] = useState<any>(null);
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as "agenda" | "clientes" | "resumo") || "agenda";
  const [activeTab, setActiveTab] = useState<"agenda" | "clientes" | "resumo" | "assinatura">(initialTab);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [selectedClient, setSelectedClient] = useState<{ name: string; phone: string; count: number } | null>(null);
  const [summaryModal, setSummaryModal] = useState<{ title: string; appointments?: Appointment[]; clients?: { name: string; phone: string; count: number }[] } | null>(null);
  const [reachedLimit, setReachedLimit] = useState(false);
  const [planName, setPlanName] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Fetch plan_name from profiles
  useEffect(() => {
    if (!userId) return;
    supabase.from('profiles').select('plan_name').eq('user_id', userId).single()
      .then(({ data }) => {
        if (data?.plan_name) setPlanName(data.plan_name.toLowerCase().trim());
        else setPlanName('gratuito');
      });
  }, [userId]);

  const isPremiumPlan = planName && !['gratuito', 'bronze', 'basic'].includes(planName);
  const isGoldOrAbove = planName && ['ouro', 'diamante', 'platina'].includes(planName || '');

  const branchConfig = settings ? getBranchConfig(settings.branchType, settings.customBranchData) : null;
  const BranchIcon = branchConfig?.icon;
  const freePlan = settings ? isFreePlan(settings.plan) : true;
  const planConfig = settings ? getPlanConfig((settings.plan as any) || 'gratuito') : getPlanConfig('gratuito');

  const reload = useCallback(async () => {
    if (!userId) return;
    const [appts, cls, rev, sett] = await Promise.all([
      getAppointments(userId),
      getUniqueClients(userId),
      getRevenueSummary(userId),
      getSettings(userId),
    ]);
    setAppointments(appts);
    setClients(cls);
    setRevenue(rev);
    setSettings(sett);
    const limit = await hasReachedLimit(userId, sett.plan);
    setReachedLimit(limit);
  }, [userId]);

  useEffect(() => { reload(); }, [reload]);

  const dayAppointments = appointments
    .filter((a) => a.date === format(selectedDate, "yyyy-MM-dd"))
    .sort((a, b) => a.time.localeCompare(b.time));

  const newCount = appointments.filter((a) => a.isNew).length;

  const handleDeleteAppointment = async (id: string) => {
    await deleteAppointment(id);
    reload();
  };

  const handleEditAppointment = (_appt: Appointment) => {
    setSelectedAppointment(null);
    toast({ title: "Em breve!", description: "A edição de agendamentos estará disponível em breve." });
  };

  const handleNewAppointment = () => {
    if (freePlan && reachedLimit) {
      toast({
        title: "Limite atingido!",
        description: "Você atingiu o limite do plano gratuito. Faça upgrade para continuar agendando.",
      });
      navigate("/assinatura");
      return;
    }
    navigate("/agendar");
  };

  const FREE_LIMIT = 5;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary px-4 pb-8 pt-6">
        <div className="mx-auto max-w-lg">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-3">
{(() => {
                const businessLabel = settings?.businessName && settings.businessName.trim().length > 0
                  ? settings.businessName.trim()
                  : (branchConfig?.label || settings?.branchType || '');
                const initial = businessLabel.charAt(0).toUpperCase() || '?';
                const AVATAR_COLORS = ['#2D5A5A', '#4A6984', '#8B435C', '#B08D57', '#546E7A'];
                const colorIndex = businessLabel
                  ? businessLabel.split('').reduce((acc: number, c: string) => acc + c.charCodeAt(0), 0) % AVATAR_COLORS.length
                  : 0;
                const bgColor = AVATAR_COLORS[colorIndex];
                return (
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                    style={{ backgroundColor: bgColor, color: '#fff' }}
                  >
                    {initial}
                  </div>
                );
              })()}
              <div>
                <p className="text-primary-foreground/70 text-sm font-medium flex items-center gap-1.5">
                  {settings?.whatsappNumber ? `WhatsApp: ${settings.whatsappNumber}` : (branchConfig?.label || "Painel do Profissional")}
                </p>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-primary-foreground">{settings?.businessName || "AgendaPop"}</h1>
                  {isGoldOrAbove && planName && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        borderColor: '#BF953F',
                        background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)',
                        color: '#000',
                      }}
                    >
                      <Crown className="h-3 w-3" />
                      Plano {planName.charAt(0).toUpperCase() + planName.slice(1)}
                    </span>
                  )}
                </div>
              </div>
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
              <button
                onClick={async () => { await signOut(); navigate("/login"); }}
                className="rounded-full bg-primary-foreground/20 p-2 hover:bg-primary-foreground/30 transition-colors"
              >
                <LogOut className="h-4 w-4 text-primary-foreground" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Subscription expiration banner */}
      <SubscriptionBanner />

      {/* Free plan warning */}
      {freePlan && reachedLimit && (
        <div className="mx-auto max-w-lg px-4 mb-4">
          <div className="rounded-xl bg-warning/10 border border-warning/30 p-4 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Você atingiu o limite do plano gratuito.
            </p>
            <p className="text-xs text-muted-foreground">Faça upgrade para continuar agendando.</p>
            <Button size="sm" onClick={() => navigate("/assinatura")} className="gradient-primary text-xs">
              Ver Planos
            </Button>
          </div>
        </div>
      )}

      {/* Gold upgrade banner for free plan users */}
      {!isPremiumPlan && freePlan && !reachedLimit && (
        <div className="mx-auto max-w-lg px-4 -mt-2 mb-2">
          <button
            onClick={() => navigate("/assinatura")}
            className="w-full rounded-xl p-3 flex items-center gap-3 transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728, #FBF5B7, #AA771C)' }}
          >
            <Crown className="h-5 w-5 text-black shrink-0" />
            <div className="flex-1 text-left">
              <p className="text-xs font-bold text-black">Desbloqueie o AgendaPop Premium</p>
              <p className="text-[10px] text-black/70">Agendamentos ilimitados e mais recursos → Ver Planos</p>
            </div>
          </button>
        </div>
      )}

      <main className="mx-auto max-w-lg px-4 space-y-5 pb-24">
        {activeTab === "agenda" && (
          <>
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
                  {dayAppointments.map((appt, index) => {
                    const isLocked = freePlan && index >= FREE_LIMIT;
                    if (isLocked) {
                      return (
                        <div key={appt.id} className="rounded-xl bg-muted p-4 shadow-card flex items-center justify-between opacity-60">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Lock className="h-4 w-4" />
                            <span>Agendamento bloqueado</span>
                          </div>
                          <Button size="sm" variant="outline" onClick={() => navigate("/assinatura")} className="text-xs">
                            Fazer Upgrade
                          </Button>
                        </div>
                      );
                    }
                    return (
                      <div key={appt.id} onClick={() => setSelectedAppointment(appt)} className="cursor-pointer">
                        <AppointmentCard appointment={appt} onUpdate={reload} plan={settings?.plan || 'gratuito'} businessName={settings?.businessName} />
                      </div>
                    );
                  })}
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
                <div
                  key={i}
                  onClick={() => setSelectedClient(c)}
                  className="rounded-xl bg-card p-4 shadow-card flex items-center justify-between cursor-pointer hover:shadow-card-hover transition-shadow"
                >
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const phone = c.phone.replace(/\D/g, '');
                        if (!phone) return;
                        const text = encodeURIComponent(`Olá ${c.name}, aqui é da ${settings?.businessName || 'nossa empresa'}. Como podemos ajudar?`);
                        window.open(`https://wa.me/55${phone}?text=${text}`, "_blank", "noopener,noreferrer");
                      }}
                      className="rounded-full p-2 bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-white transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-medium bg-accent text-accent-foreground px-2.5 py-1 rounded-full">
                      {c.count} agendamento{c.count !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "resumo" && revenue && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Resumo de Faturamento</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Hoje", value: revenue.todayCount, sub: "agendamentos", onClick: () => setSummaryModal({ title: "Agendamentos de Hoje", appointments: revenue.todayAppts }) },
                { label: "Este Mês", value: revenue.monthCount, sub: "agendamentos", onClick: () => setSummaryModal({ title: "Agendamentos do Mês", appointments: revenue.monthAppts }) },
                { label: "Total Geral", value: revenue.totalCount, sub: "agendamentos", onClick: () => setSummaryModal({ title: "Histórico Completo", appointments: revenue.allAppts }) },
                { label: "Clientes", value: clients.length, sub: "únicos", onClick: () => setSummaryModal({ title: "Clientes Únicos", clients }) },
              ].map((item, i) => (
                <button
                  key={i}
                  onClick={item.onClick}
                  className="rounded-xl bg-card p-4 shadow-card text-center hover:shadow-card-hover transition-shadow"
                >
                  <p className="text-2xl font-bold text-primary">{item.value}</p>
                  <p className="text-xs font-semibold text-foreground mt-1">{item.label}</p>
                  <p className="text-[10px] text-muted-foreground">{item.sub}</p>
                </button>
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

      {/* FAB — above bottom nav */}
      <button
        onClick={handleNewAppointment}
        className="fixed right-5 z-[60] h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center"
        style={{ bottom: '80px', background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)' }}
      >
        <Plus className="h-7 w-7 text-black" />
      </button>

      {/* Modals */}
      {selectedAppointment && (
        <AppointmentDetailModal
          appointment={selectedAppointment}
          open={!!selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onDelete={handleDeleteAppointment}
          onEdit={handleEditAppointment}
          plan={settings?.plan || 'gratuito'}
          businessName={settings?.businessName}
        />
      )}

      {selectedClient && (
        <ClientDetailModal
          client={selectedClient}
          appointments={appointments}
          open={!!selectedClient}
          onClose={() => setSelectedClient(null)}
          businessName={settings?.businessName}
        />
      )}

      {summaryModal && (
        <SummaryDetailModal
          title={summaryModal.title}
          appointments={summaryModal.appointments}
          clients={summaryModal.clients}
          open={!!summaryModal}
          onClose={() => setSummaryModal(null)}
        />
      )}
      <BottomNav activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab as any)} />
      <InstallPrompt />
    </div>
  );
}
