import { useState, useEffect } from "react";
import { format, setHours, setMinutes } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, CalendarDays, Check, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getBranchConfig } from "@/lib/branches";
import { getSettings, type ProfessionalSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { salvarAgendamento, getProfissionais } from "@/lib/agendamentos";
import { checkAppointmentLimit } from "@/lib/plans";
import { toast } from "sonner";

const DURATION_OPTIONS = [
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "1 hora", value: 60 },
  { label: "1h30", value: 90 },
  { label: "2 horas", value: 120 },
];

const TIME_SLOTS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
];

export default function BookingForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || "";

  const [settings, setSettings] = useState<ProfessionalSettings | null>(null);
  const [professionals, setProfessionals] = useState<{ id: string; name: string }[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(30);
  const [professionalId, setProfessionalId] = useState("");
  const [extraField, setExtraField] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userId) {
      getSettings(userId).then(setSettings);
      getProfissionais(userId).then((profs) => {
        setProfessionals(profs);
        if (profs.length === 1) setProfessionalId(profs[0].id);
      });
    }
  }, [userId]);

  const branchConfig = settings
    ? getBranchConfig(settings.branchType, settings.customBranchData)
    : null;
  const services = branchConfig?.services || ["Consulta", "Outro"];

  const availableSlots = settings
    ? TIME_SLOTS.filter((slot) => {
        if (slot < settings.workStartTime || slot >= settings.workEndTime) return false;
        if (date && !settings.workDays.includes(date.getDay())) return false;
        return true;
      })
    : TIME_SLOTS;

  const canSubmit =
    name.trim() && phone.trim() && service && date && time && professionalId;

  const handleSubmit = async () => {
    if (!canSubmit || !date || !userId) return;
    setSaving(true);

    // Check plan limit
    const plan = settings?.plan || "gratuito";
    const limitCheck = await checkAppointmentLimit(userId, plan);
    if (!limitCheck.allowed) {
      toast.error("Limite atingido", { description: limitCheck.message });
      navigate("/assinatura");
      setSaving(false);
      return;
    }

    // Build start datetime
    const [h, m] = time.split(":").map(Number);
    const inicio = setMinutes(setHours(date, h), m);

    const result = await salvarAgendamento({
      userId,
      profissionalId: professionalId,
      clientName: name.trim(),
      clientPhone: phone.trim(),
      service,
      inicio,
      duracaoMinutos: duration,
      extraField: extraField.trim() || undefined,
    });

    setSaving(false);

    if (!result.success) {
      toast.error("Conflito de horário", { description: result.message });
      return;
    }

    toast.success(result.message);
    setConfirmed(true);
  };

  if (confirmed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-sm w-full text-center space-y-6">
          <div className="mx-auto w-20 h-20 rounded-full gradient-primary flex items-center justify-center shadow-lg">
            <Check className="h-10 w-10 text-primary-foreground" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-foreground">
              Agendamento Confirmado!
            </h1>
            <p className="text-muted-foreground text-sm">
              {name}, seu horário está reservado para{" "}
              <span className="font-semibold text-foreground">
                {date && format(date, "dd/MM/yyyy")} às {time}
              </span>
              .
            </p>
            <p className="text-muted-foreground text-sm">
              Duração: {duration} min (+15 min intervalo)
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate("/")} className="gradient-primary">
              Voltar ao Painel
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmed(false);
                setName("");
                setPhone("");
                setService("");
                setDate(undefined);
                setTime("");
                setExtraField("");
              }}
            >
              Novo Agendamento
            </Button>
          </div>
        </div>
      </div>
    );
  }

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
          <h1 className="text-xl font-bold text-primary-foreground">
            Novo Agendamento
          </h1>
          {branchConfig && (
            <p className="text-primary-foreground/60 text-xs mt-0.5">
              {branchConfig.label}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-5">
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-5">
          {/* Professional selector */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Profissional
            </label>
            {professionals.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum profissional cadastrado.{" "}
                <button
                  onClick={() => navigate("/configuracoes")}
                  className="text-primary underline"
                >
                  Cadastrar
                </button>
              </p>
            ) : professionals.length === 1 ? (
              <p className="text-sm font-semibold text-foreground">
                {professionals[0].name}
              </p>
            ) : (
              <Select value={professionalId} onValueChange={setProfessionalId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o profissional" />
                </SelectTrigger>
                <SelectContent>
                  {professionals.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Nome do Cliente
            </label>
            <Input
              placeholder="Digite o nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              WhatsApp
            </label>
            <Input
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={20}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Serviço
            </label>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => (
                <button
                  key={s}
                  onClick={() => setService(s)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
                    service === s
                      ? "gradient-primary text-primary-foreground shadow-sm"
                      : "bg-secondary text-secondary-foreground hover:bg-accent"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {branchConfig?.extraFieldLabel && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                {branchConfig.extraFieldLabel}
              </label>
              {settings?.branchType === "manutencao" ? (
                <Textarea
                  placeholder={branchConfig.extraFieldPlaceholder}
                  value={extraField}
                  onChange={(e) => setExtraField(e.target.value)}
                  maxLength={300}
                  rows={3}
                />
              ) : (
                <Input
                  placeholder={branchConfig.extraFieldPlaceholder}
                  value={extraField}
                  onChange={(e) => setExtraField(e.target.value)}
                  maxLength={100}
                />
              )}
            </div>
          )}

          {/* Duration */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Duração do Atendimento
            </label>
            <div className="flex flex-wrap gap-2">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setDuration(opt.value)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
                    duration === opt.value
                      ? "gradient-primary text-primary-foreground shadow-sm"
                      : "bg-secondary text-secondary-foreground hover:bg-accent"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground">
              +15 min de intervalo entre atendimentos
            </p>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Data</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarDays className="mr-2 h-4 w-4" />
                  {date
                    ? format(date, "dd 'de' MMMM, yyyy", { locale: ptBR })
                    : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => {
                    setDate(d);
                    setTime("");
                  }}
                  disabled={(d) =>
                    d < new Date(new Date().setHours(0, 0, 0, 0)) ||
                    (settings
                      ? !settings.workDays.includes(d.getDay())
                      : false)
                  }
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Time */}
          {date && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Horário
              </label>
              <div className="grid grid-cols-4 gap-2">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setTime(slot)}
                    className={cn(
                      "rounded-lg py-2 text-sm font-medium transition-all",
                      time === slot
                        ? "gradient-primary text-primary-foreground shadow-sm"
                        : "bg-secondary text-secondary-foreground hover:bg-accent"
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <Button
          className="w-full gradient-primary h-12 text-base font-semibold shadow-md"
          disabled={!canSubmit || saving}
          onClick={handleSubmit}
        >
          {saving ? "Salvando..." : "Confirmar Agendamento"}
        </Button>
      </main>
    </div>
  );
}
