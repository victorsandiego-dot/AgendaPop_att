import { useState, useEffect } from "react";
import { ArrowLeft, Save, Building2, Phone, Clock, Scissors, Plus, X, Sparkles, Trash2, AlertTriangle, Pencil, Crown, Timer, Copy, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getSettings, saveSettings, type ProfessionalSettings, type WeekSchedule, DEFAULT_WEEK_SCHEDULE } from "@/lib/settings";
import { Switch } from "@/components/ui/switch";
import { BRANCHES, type BranchType } from "@/lib/branches";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { SubscriptionBanner } from "@/components/SubscriptionBanner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TIME_OPTIONS: string[] = [];
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 30) {
    TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
}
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

const DAYS = [
  { value: 0, label: "Dom" },
  { value: 1, label: "Seg" },
  { value: 2, label: "Ter" },
  { value: 3, label: "Qua" },
  { value: 4, label: "Qui" },
  { value: 5, label: "Sex" },
  { value: 6, label: "Sáb" },
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const userId = user?.id || '';
  const [deleting, setDeleting] = useState(false);
  const [settings, setSettingsState] = useState<ProfessionalSettings | null>(null);
  const [services, setServices] = useState<string[]>([]);
  const [serviceDurations, setServiceDurations] = useState<Record<string, number>>({});
  const [newService, setNewService] = useState("");
  const [extraLabel, setExtraLabel] = useState("");
  const [extraPlaceholder, setExtraPlaceholder] = useState("");
  const [editingBusiness, setEditingBusiness] = useState(false);
  const [backupBusiness, setBackupBusiness] = useState<{ businessName: string; whatsappNumber: string } | null>(null);
  const [savingBusiness, setSavingBusiness] = useState(false);
  const [planName, setPlanName] = useState<string | null>(null);

  // Fetch plan_name from profiles
  useEffect(() => {
    if (!userId) return;
    supabase.from('profiles').select('plan_name').eq('user_id', userId).single()
      .then(({ data }) => {
        if (data?.plan_name) setPlanName(data.plan_name.toLowerCase().trim());
        else setPlanName('gratuito');
      });
  }, [userId]);

  const showTeamSection = planName && !['gratuito', 'prata'].includes(planName);
  const isGoldOrAbove = planName && ['ouro', 'diamante', 'platina'].includes(planName || '');

  useEffect(() => {
    if (userId) {
      getSettings(userId).then((s) => {
        setSettingsState(s);
        const branchDef = BRANCHES.find(b => b.id === s.branchType);
        const svcList = s.services.length > 0 ? s.services : (branchDef?.services || []);
        setServices(svcList);
        // Load durations: saved custom > branch defaults > 30
        const durations: Record<string, number> = {};
        const savedDurations = (s.customBranchData as any)?.serviceDurations || {};
        svcList.forEach(svc => {
          durations[svc] = savedDurations[svc] ?? branchDef?.serviceDurations?.[svc] ?? 30;
        });
        setServiceDurations(durations);
        if (s.branchType === 'outros' && s.customBranchData) {
          setExtraLabel(s.customBranchData.extraFieldLabel || '');
          setExtraPlaceholder(s.customBranchData.extraFieldPlaceholder || '');
        }
      });
    }
  }, [userId]);

  if (!settings) return null;

  const branchConfig = BRANCHES.find(b => b.id === settings.branchType);
  const BranchIcon = branchConfig?.icon || Scissors;

  const toggleDay = (day: number) => {
    setSettingsState((s) => {
      if (!s) return s;
      const ws = { ...s.weekSchedule };
      ws[String(day)] = { ...ws[String(day)], open: !ws[String(day)]?.open };
      const workDays = Object.entries(ws).filter(([, v]) => v.open).map(([k]) => Number(k)).sort();
      return { ...s, weekSchedule: ws, workDays };
    });
  };

  const updateDayTime = (day: number, field: 'start' | 'end', value: string) => {
    setSettingsState((s) => {
      if (!s) return s;
      const ws = { ...s.weekSchedule };
      ws[String(day)] = { ...ws[String(day)], [field]: value };
      return { ...s, weekSchedule: ws };
    });
  };

  const applyMondayToAll = () => {
    setSettingsState((s) => {
      if (!s) return s;
      const ws = { ...s.weekSchedule };
      const monday = ws['1'] || { open: false, start: '08:00', end: '18:00' };
      if (!monday.open) return s;
      Object.keys(ws).forEach((key) => {
        if (key !== '1' && ws[key]?.open) {
          ws[key] = { ...ws[key], start: monday.start, end: monday.end };
        }
      });
      return { ...s, weekSchedule: ws };
    });
    toast({ title: "Horários aplicados a todos os dias ativos!" });
  };

  const addService = () => {
    const s = newService.trim();
    if (s && !services.includes(s)) {
      setServices(prev => [...prev, s]);
      setServiceDurations(prev => ({ ...prev, [s]: 30 }));
      setNewService("");
    }
  };

  const removeService = (service: string) => {
    setServices(prev => prev.filter(s => s !== service));
    setServiceDurations(prev => {
      const next = { ...prev };
      delete next[service];
      return next;
    });
  };

  const updateServiceDuration = (service: string, minutes: number) => {
    setServiceDurations(prev => ({ ...prev, [service]: Math.max(5, Math.min(480, minutes)) }));
  };

  const handleSave = async () => {
    if (!userId || !settings) return;

    const customBranchData = {
      ...(settings.customBranchData as Record<string, any> || {}),
      serviceDurations,
      ...(settings.branchType === 'outros' ? {
        extraFieldLabel: extraLabel,
        extraFieldPlaceholder: extraPlaceholder,
      } : {}),
    };

    try {
      await saveSettings(userId, {
        ...settings,
        services,
        customBranchData: customBranchData as Record<string, any>,
      });
      toast({ title: "Configurações salvas!", description: "Seus dados foram atualizados na tabela profissionais." });
    } catch (err: any) {
      console.error('Erro ao salvar:', err);
      toast({ title: "Erro ao salvar", description: err?.message || "Tente novamente.", variant: "destructive" });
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
          <h1 className="text-xl font-bold text-primary-foreground">Configurações</h1>
        </div>
      </header>

      <SubscriptionBanner />
      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-5">
        {/* Business Info */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Building2 className="h-4 w-4 text-primary" />
              Dados do Negócio
            </div>
            {!editingBusiness && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs gap-1.5 text-primary"
                onClick={() => {
                  setBackupBusiness({ businessName: settings.businessName, whatsappNumber: settings.whatsappNumber });
                  setEditingBusiness(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar Dados
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Nome do Negócio</label>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Ex: Barbearia do João"
                value={settings.businessName}
                onChange={(e) => setSettingsState((s) => s ? ({ ...s, businessName: e.target.value }) : s)}
                maxLength={100}
                readOnly={!editingBusiness}
                className={cn("flex-1", !editingBusiness && "opacity-60 cursor-default")}
              />
              {isGoldOrAbove && planName && (
                <span
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase shrink-0"
                  style={{
                    borderColor: '#BF953F',
                    background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)',
                    color: '#000',
                  }}
                >
                  <Crown className="h-3 w-3" />
                  {planName.charAt(0).toUpperCase() + planName.slice(1)}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary" />
              Seu WhatsApp (com DDD)
            </label>
            <Input
              placeholder="11999999999"
              value={settings.whatsappNumber}
              onChange={(e) =>
                setSettingsState((s) => s ? ({ ...s, whatsappNumber: e.target.value.replace(/\D/g, "") }) : s)
              }
              maxLength={13}
              readOnly={!editingBusiness}
              className={cn(!editingBusiness && "opacity-60 cursor-default")}
            />
            <p className="text-[11px] text-muted-foreground">
              Usado nos links de lembrete enviados aos clientes.
            </p>
          </div>

          {editingBusiness && (
            <div className="flex gap-2 pt-1">
              <Button
                className="flex-1 gradient-primary font-semibold"
                disabled={savingBusiness}
                onClick={async () => {
                  if (!userId || !settings) return;
                  setSavingBusiness(true);
                  try {
                    await saveSettings(userId, { businessName: settings.businessName, whatsappNumber: settings.whatsappNumber });
                    setEditingBusiness(false);
                    setBackupBusiness(null);
                    toast({ title: "Dados atualizados!", description: "Nome e WhatsApp foram salvos com sucesso." });
                  } catch (err: any) {
                    toast({ title: "Erro ao salvar", description: err?.message || "Tente novamente.", variant: "destructive" });
                  } finally {
                    setSavingBusiness(false);
                  }
                }}
              >
                <Save className="h-4 w-4 mr-1.5" />
                {savingBusiness ? "Salvando..." : "Salvar Alterações"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (backupBusiness) {
                    setSettingsState((s) => s ? ({ ...s, ...backupBusiness }) : s);
                  }
                  setEditingBusiness(false);
                  setBackupBusiness(null);
                }}
              >
                Cancelar
              </Button>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Ramo de Atuação</label>
            <div className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2.5">
              <BranchIcon className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-foreground">{branchConfig?.label || settings.branchType}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Para mudar o ramo, entre em contato com o suporte.
            </p>
          </div>
        </div>

        {/* Services */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            Serviços Oferecidos
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Adicionar serviço"
              value={newService}
              onChange={(e) => setNewService(e.target.value)}
              maxLength={50}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addService())}
            />
            <Button type="button" size="sm" onClick={addService} className="gradient-primary px-3 shrink-0">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {services.length > 0 && (
            <div className="space-y-2">
              {services.map((s) => (
                <div
                  key={s}
                  className="flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2.5"
                >
                  <span className="text-sm font-medium text-primary flex-1 min-w-0 truncate">{s}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Timer className="h-3.5 w-3.5 text-primary/60" />
                    <Input
                      type="number"
                      min={5}
                      max={480}
                      value={serviceDurations[s] || 30}
                      onChange={(e) => updateServiceDuration(s, parseInt(e.target.value) || 30)}
                      className="h-7 w-16 text-xs text-center px-1"
                    />
                    <span className="text-[10px] text-muted-foreground">min</span>
                  </div>
                  <button onClick={() => removeService(s)} className="text-primary/50 hover:text-destructive ml-1 shrink-0">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {settings.branchType === 'outros' && (
            <div className="space-y-3 pt-2 border-t border-border">
              <p className="text-xs font-medium text-muted-foreground">Campo Extra do Agendamento</p>
              <Input
                placeholder="Rótulo do campo (ex: Estilo preferido)"
                value={extraLabel}
                onChange={(e) => setExtraLabel(e.target.value)}
                maxLength={50}
              />
              {extraLabel && (
                <Input
                  placeholder="Texto de exemplo"
                  value={extraPlaceholder}
                  onChange={(e) => setExtraPlaceholder(e.target.value)}
                  maxLength={80}
                />
              )}
            </div>
          )}
        </div>

        {/* Work Hours */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Clock className="h-4 w-4 text-primary" />
            Horário de Atendimento
          </div>

          <div className="space-y-3">
            {DAYS.map((day) => {
              const schedule = settings.weekSchedule?.[String(day.value)] || { open: false, start: '08:00', end: '18:00' };
              return (
                <div key={day.value} className={cn(
                  "rounded-xl border px-3 py-3 transition-all sm:px-4",
                  schedule.open ? "border-primary/20 bg-primary/5" : "border-border bg-muted/30"
                )}>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <Switch
                      checked={schedule.open}
                      onCheckedChange={() => toggleDay(day.value)}
                    />
                    <span className={cn(
                      "text-sm font-semibold w-10 shrink-0",
                      schedule.open ? "text-foreground" : "text-muted-foreground"
                    )}>
                      {day.label}
                    </span>
                    {!schedule.open && (
                      <span className="text-[11px] text-muted-foreground font-medium ml-auto">Fechado</span>
                    )}
                  </div>
                  {schedule.open && (
                    <div className="flex items-center gap-2 mt-2 pl-[52px] sm:pl-[56px]">
                      <Select
                        value={schedule.start}
                        onValueChange={(v) => updateDayTime(day.value, 'start', v)}
                      >
                        <SelectTrigger className="h-9 text-sm flex-1 min-w-0 bg-background border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-48">
                          {TIME_OPTIONS.map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <span className="text-xs text-muted-foreground shrink-0">às</span>
                      <Select
                        value={schedule.end}
                        onValueChange={(v) => updateDayTime(day.value, 'end', v)}
                      >
                        <SelectTrigger className="h-9 text-sm flex-1 min-w-0 bg-background border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-48">
                          {TIME_OPTIONS.map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={applyMondayToAll}
            className="w-full mt-2 border-primary/30 text-primary hover:bg-primary/10 text-sm"
          >
            <Copy className="h-4 w-4 mr-2" />
            Aplicar a todos os dias selecionados
          </Button>
        </div>

        <Button onClick={handleSave} className="w-full gradient-primary h-12 text-base font-semibold shadow-md">
          <Save className="h-4 w-4 mr-2" />
          Salvar Configurações
        </Button>

        {/* Team Management */}
        {showTeamSection && (
          <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Users className="h-4 w-4 text-primary" />
              Gerenciar Equipe
            </div>
            <p className="text-xs text-muted-foreground">
              Cadastre e gerencie os profissionais da sua equipe.
            </p>
            <Button
              onClick={() => navigate("/equipe")}
              className="w-full h-12 text-base font-semibold shadow-md"
              style={{ background: 'linear-gradient(135deg, #BF953F, #FCF6BA, #B38728)' }}
            >
              <Users className="h-4 w-4 mr-2 text-black" />
              <span className="text-black">Configurar Profissionais</span>
            </Button>
          </div>
        )}

        {/* Subscription */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Crown className="h-4 w-4 text-primary" />
            Assinatura
          </div>
          <p className="text-xs text-muted-foreground">
            Gerencie seu plano e desbloqueie mais recursos para o seu negócio.
          </p>
          <Button
            onClick={() => navigate("/assinatura")}
            className="w-full gradient-primary h-12 text-base font-semibold shadow-md"
          >
            <Crown className="h-4 w-4 mr-2" />
            Gerenciar Assinatura
          </Button>
        </div>

        {/* Delete Account */}
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-4 border border-destructive/20">
          <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <Trash2 className="h-4 w-4" />
            Zona de Perigo
          </div>
          <p className="text-xs text-muted-foreground">
            Ao excluir sua conta, todos os agendamentos, dados de clientes e configurações serão apagados permanentemente. Você poderá criar uma nova conta com o mesmo e-mail.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full" disabled={deleting}>
                <Trash2 className="h-4 w-4 mr-2" />
                {deleting ? "Excluindo..." : "Excluir Minha Conta"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Excluir Conta Permanentemente
                </AlertDialogTitle>
                <AlertDialogDescription>
                  <strong>Aviso:</strong> Isso apagará permanentemente todos os seus agendamentos, clientes e configurações. Você poderá criar uma nova conta com este mesmo e-mail após a exclusão.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={async () => {
                    setDeleting(true);
                    try {
                      // Delete agendamentos
                      await supabase.from('agendamentos').delete().eq('user_id', userId);
                      // Delete profissionais
                      await supabase.from('profissionais').delete().eq('user_id', userId);
                      // Delete profile
                      await supabase.from('profiles').delete().eq('user_id', userId);

                      toast({ title: "Conta excluída", description: "Seus dados foram removidos. Redirecionando..." });

                      await signOut();
                      navigate("/signup");
                    } catch (err: any) {
                      console.error('Erro ao excluir conta:', err);
                      toast({ title: "Erro", description: "Não foi possível excluir. Tente novamente.", variant: "destructive" });
                      setDeleting(false);
                    }
                  }}
                >
                  Sim, excluir tudo
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </main>
    </div>
  );
}
