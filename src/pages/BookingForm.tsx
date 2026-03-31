import { useState, useEffect } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, CalendarDays, Check } from "lucide-react";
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
  saveAppointment,
  getBookedTimes,
  TIME_SLOTS,
} from "@/lib/appointments";
import { getBranchConfig } from "@/lib/branches";
import { getSettings, type ProfessionalSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";

export default function BookingForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || '';

  const [settings, setSettings] = useState<ProfessionalSettings | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState("");
  const [extraField, setExtraField] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);

  useEffect(() => {
    if (userId) {
      getSettings(userId).then(setSettings);
    }
  }, [userId]);

  useEffect(() => {
    if (userId && date) {
      getBookedTimes(userId, format(date, "yyyy-MM-dd")).then(setBookedTimes);
    }
  }, [userId, date]);

  const branchConfig = settings ? getBranchConfig(settings.branchType, settings.customBranchData) : null;
  const services = branchConfig?.services || ["Consulta", "Outro"];

  const availableSlots = settings ? TIME_SLOTS.filter((slot) => {
    if (slot < settings.workStartTime || slot >= settings.workEndTime) return false;
    if (date && !settings.workDays.includes(date.getDay())) return false;
    return true;
  }) : TIME_SLOTS;

  const canSubmit = name.trim() && phone.trim() && service && date && time;

  const handleSubmit = async () => {
    if (!canSubmit || !date || !userId) return;

    // Check plan limit before saving
    const plan = settings?.plan || 'gratuito';
    const { checkAppointmentLimit } = await import("@/lib/plans");
    const limitCheck = await checkAppointmentLimit(userId, plan);

    if (!limitCheck.allowed) {
      const { toast } = await import("sonner");
      toast.error("Limite atingido", {
        description: limitCheck.message,
      });
      navigate("/assinatura");
      return;
    }

    await saveAppointment(userId, {
      clientName: name.trim(),
      clientPhone: phone.trim(),
      service,
      date: format(date, "yyyy-MM-dd"),
      time,
      extraField: extraField.trim() || undefined,
    });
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
            <h1 className="text-2xl font-bold text-foreground">Agendamento Confirmado!</h1>
            <p className="text-muted-foreground text-sm">
              {name}, seu horário está reservado para{" "}
              <span className="font-semibold text-foreground">
                {date && format(date, "dd/MM/yyyy")} às {time}
              </span>
              .
            </p>
            <p className="text-muted-foreground text-sm">
              Serviço: <span className="font-semibold text-foreground">{service}</span>
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate("/")} className="gradient-primary">
              Voltar ao Painel
            </Button>
            <Button variant="outline" onClick={() => {
              setConfirmed(false);
              setName(""); setPhone(""); setService(""); setDate(undefined); setTime(""); setExtraField("");
            }}>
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
          <button onClick={() => navigate("/")} className="flex items-center gap-1 text-primary-foreground/70 text-sm mb-2 hover:text-primary-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <h1 className="text-xl font-bold text-primary-foreground">Novo Agendamento</h1>
          {branchConfig && (
            <p className="text-primary-foreground/60 text-xs mt-0.5">{branchConfig.label}</p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-5">
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Nome do Cliente</label>
            <Input placeholder="Digite o nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">WhatsApp</label>
            <Input placeholder="(11) 99999-9999" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Serviço</label>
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
              <label className="text-sm font-medium text-foreground">{branchConfig.extraFieldLabel}</label>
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

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Data</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
                >
                  <CalendarDays className="mr-2 h-4 w-4" />
                  {date ? format(date, "dd 'de' MMMM, yyyy", { locale: ptBR }) : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => { setDate(d); setTime(""); }}
                  disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0)) || (settings ? !settings.workDays.includes(d.getDay()) : false)}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {date && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Horário</label>
              <div className="grid grid-cols-4 gap-2">
                {availableSlots.map((slot) => {
                  const booked = bookedTimes.includes(slot);
                  return (
                    <button
                      key={slot}
                      disabled={booked}
                      onClick={() => setTime(slot)}
                      className={cn(
                        "rounded-lg py-2 text-sm font-medium transition-all",
                        booked
                          ? "bg-muted text-muted-foreground/40 cursor-not-allowed line-through"
                          : time === slot
                          ? "gradient-primary text-primary-foreground shadow-sm"
                          : "bg-secondary text-secondary-foreground hover:bg-accent"
                      )}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <Button
          className="w-full gradient-primary h-12 text-base font-semibold shadow-md"
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          Confirmar Agendamento
        </Button>
      </main>
    </div>
  );
}
