import { useState, useEffect, useMemo } from "react";
import { format, setHours, setMinutes, addMinutes } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, CalendarDays, Check, Clock, MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { getBranchConfig, getTotalServiceDuration, getServiceDuration } from "@/lib/branches";
import { getSettings, type ProfessionalSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { salvarAgendamento } from "@/lib/agendamentos";
import { supabase } from "@/lib/supabase";
import { checkAppointmentLimit } from "@/lib/plans";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { generateWhatsAppLink, openWhatsAppLink, formatDateBR } from "@/lib/appointments";

const TIME_SLOTS = [
  "06:00", "06:30", "07:00", "07:30",
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30", "21:00", "21:30", "22:00",
];

/** Convert "HH:mm" to total minutes for easy math */
function slotToMinutes(slot: string): number {
  const [h, m] = slot.split(":").map(Number);
  return h * 60 + m;
}

export default function BookingForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || "";

  const [settings, setSettings] = useState<ProfessionalSettings | null>(null);
  const [professionals, setProfessionals] = useState<{ id: string; name: string }[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState("");
  const [professionalId, setProfessionalId] = useState("");
  const [saving, setSaving] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);

  useEffect(() => {
    if (!userId) return;
    getSettings(userId).then(setSettings);
    supabase
      .from('profissionais')
      .select('id, nome_negocio')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const prof = { id: data.id, name: data.nome_negocio || 'Meu Negócio' };
          setProfessionals([prof]);
          setProfessionalId(prof.id);
        }
      });
  }, [userId]);

  const branchConfig = settings
    ? getBranchConfig(settings.branchType, settings.customBranchData)
    : null;
  const services = branchConfig?.services || ["Consulta", "Outro"];

  // Calculate total duration based on selected services
  const totalDuration = useMemo(() => {
    if (!branchConfig) return 30;
    return getTotalServiceDuration(branchConfig, selectedServices);
  }, [branchConfig, selectedServices]);

  const toggleService = (service: string) => {
    setSelectedServices((current) =>
      current.includes(service)
        ? current.filter((s) => s !== service)
        : [...current, service]
    );
  };

  const availableSlots = settings
    ? TIME_SLOTS.filter((slot) => {
        if (slot < settings.workStartTime || slot >= settings.workEndTime) return false;
        if (date && !settings.workDays.includes(date.getDay())) return false;
        return true;
      })
    : TIME_SLOTS;

  // Compute which slots are "covered" by the selected time + duration
  const coveredSlots = useMemo(() => {
    if (!time) return new Set<string>();
    const startMin = slotToMinutes(time);
    const endMin = startMin + totalDuration;
    const covered = new Set<string>();
    for (const slot of availableSlots) {
      const sm = slotToMinutes(slot);
      if (sm >= startMin && sm < endMin) {
        covered.add(slot);
      }
    }
    return covered;
  }, [time, totalDuration, availableSlots]);

  const canSubmit = name.trim() && phone.replace(/\D/g, '').length >= 10 && date && time && professionalId;

  const handleSubmit = async () => {
    if (!canSubmit || !date || !userId) return;
    setSaving(true);

    const plan = settings?.plan || "gratuito";
    const limitCheck = await checkAppointmentLimit(userId, plan);
    if (!limitCheck.allowed) {
      toast.error("Limite atingido", { description: limitCheck.message });
      navigate("/assinatura");
      setSaving(false);
      return;
    }

    const [h, m] = time.split(":").map(Number);
    const inicio = setMinutes(setHours(date, h), m);
    const dataSelecionada = format(date, "yyyy-MM-dd");
    const horaSelecionada = time;

    const dayStart = `${dataSelecionada} 00:00:00`;
    const dayEnd = `${dataSelecionada} 23:59:59`;

    // Validação simplificada no frontend: mesmo texto de data + hora para o mesmo profissional
    const { data: agendamentosNoDia, error: erroConflito } = await supabase
      .from("agendamentos")
      .select("id, data_hora_inicio")
      .eq("profissional_id", professionalId)
      .eq("status", "confirmado")
      .gte("data_hora_inicio", dayStart)
      .lte("data_hora_inicio", dayEnd);

    if (erroConflito) {
      setSaving(false);
      toast.error("Erro ao validar conflito", { description: "Tente novamente." });
      return;
    }

    const conflitoExato = (agendamentosNoDia || []).find((item: any) => {
      const texto = String(item.data_hora_inicio || "").replace("T", " ");
      const dataTexto = texto.slice(0, 10);
      const horaTexto = texto.slice(11, 16);
      return dataTexto === dataSelecionada && horaTexto === horaSelecionada;
    });

    if (conflitoExato) {
      setSaving(false);
      toast.error("Conflito de horário", {
        description: `Este serviço requer ${durationLabel} e conflita com um agendamento às ${time}.`,
      });
      return;
    }

    const result = await salvarAgendamento({
      userId,
      profissionalId: professionalId,
      nomeCliente: name.trim(),
      telefone: phone.replace(/\D/g, '') || undefined,
      servico: selectedServices.length > 0 ? selectedServices.join(", ") : undefined,
      inicio,
      duracaoMinutos: totalDuration,
    });

    setSaving(false);

    if (!result.success) {
      toast.error("Erro ao salvar", { description: result.message });
      return;
    }

    // Refresh booked times after saving
    if (date) {
      const dataSelecionada = format(date, "yyyy-MM-dd");
      const dayStart = `${dataSelecionada} 00:00`;
      const dayEnd = `${dataSelecionada} 23:59`;
      supabase
        .from("agendamentos")
        .select("data_hora_inicio")
        .eq("profissional_id", professionalId)
        .eq("status", "confirmado")
        .gte("data_hora_inicio", dayStart)
        .lte("data_hora_inicio", dayEnd)
        .then(({ data: rows }) => {
          const times = (rows || []).map((r: any) => {
            const txt = String(r.data_hora_inicio || "").replace("T", " ");
            return txt.slice(11, 16);
          });
          setBookedTimes(times);
        });
    }

    setSuccessModalOpen(true);
  };

  const whatsappLink = date && time ? generateWhatsAppLink({
    id: '',
    clientName: name.trim(),
    clientPhone: phone.replace(/\D/g, ''),
    service: selectedServices.join(', ') || 'atendimento',
    date: format(date, 'yyyy-MM-dd'),
    time,
    isNew: false,
  }) : '';

  const handleWhatsAppAndClose = () => {
    if (whatsappLink) {
      window.open(whatsappLink, '_blank', 'noreferrer');
    }
    setSuccessModalOpen(false);
    setName(''); setPhone(''); setSelectedServices([]); setDate(undefined); setTime('');
  };

  const handleCloseModal = () => {
    setSuccessModalOpen(false);
    setName(''); setPhone(''); setSelectedServices([]); setDate(undefined); setTime('');
  };

  // Format duration for display
  const durationLabel = useMemo(() => {
    const h = Math.floor(totalDuration / 60);
    const m = totalDuration % 60;
    if (h > 0 && m > 0) return `${h}h${m}min`;
    if (h > 0) return `${h}h`;
    return `${m}min`;
  }, [totalDuration]);

  // Fetch booked times when date or professional changes
  useEffect(() => {
    if (!date || !professionalId) { setBookedTimes([]); return; }
    const dataSelecionada = format(date, "yyyy-MM-dd");
    const dayStart = `${dataSelecionada} 00:00`;
    const dayEnd = `${dataSelecionada} 23:59`;

    supabase
      .from("agendamentos")
      .select("data_hora_inicio")
      .eq("profissional_id", professionalId)
      .eq("status", "confirmado")
      .gte("data_hora_inicio", dayStart)
      .lte("data_hora_inicio", dayEnd)
      .then(({ data: rows }) => {
        const times = (rows || []).map((r: any) => {
          const txt = String(r.data_hora_inicio || "").replace("T", " ");
          return txt.slice(11, 16);
        });
        setBookedTimes(times);
      });
  }, [date, professionalId]);



  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-primary px-4 pb-6 pt-5">
        <div className="mx-auto max-w-lg">
          <button onClick={() => navigate("/")} className="flex items-center gap-1 text-primary-foreground/70 text-sm mb-2 hover:text-primary-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <h1 className="text-xl font-bold text-primary-foreground">Novo Agendamento</h1>
          {branchConfig && <p className="text-primary-foreground/60 text-xs mt-0.5">{branchConfig.label}</p>}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-5">
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-5">
          {/* Professional */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Profissional</label>
            {professionals.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum profissional cadastrado.{" "}
                <button onClick={() => navigate("/configuracoes")} className="text-primary underline">Cadastrar</button>
              </p>
            ) : professionals.length === 1 ? (
              <p className="text-sm font-semibold text-foreground">{professionals[0].name}</p>
            ) : (
              <Select value={professionalId} onValueChange={setProfessionalId}>
                <SelectTrigger><SelectValue placeholder="Selecione o profissional" /></SelectTrigger>
                <SelectContent>
                  {professionals.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Client name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Nome do Cliente</label>
            <Input placeholder="Digite o nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </div>


          {/* Phone / WhatsApp */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Telefone / WhatsApp <span className="text-destructive">*</span></label>
            <Input
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => {
                let digits = e.target.value.replace(/\D/g, '').slice(0, 11);
                let masked = '';
                if (digits.length > 0) masked += '(' + digits.slice(0, 2);
                if (digits.length >= 2) masked += ') ';
                if (digits.length > 2) masked += digits.slice(2, 7);
                if (digits.length > 7) masked += '-' + digits.slice(7, 11);
                setPhone(masked);
              }}
              maxLength={16}
            />
          </div>

          {/* Service (optional, multi-select) */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Serviço(s) <span className="text-muted-foreground text-xs">(opcional)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => {
                const dur = branchConfig ? getServiceDuration(branchConfig, s) : 30;
                return (
                  <button
                    key={s}
                    onClick={() => toggleService(s)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
                      selectedServices.includes(s)
                        ? "gradient-primary text-primary-foreground shadow-sm"
                        : "bg-secondary text-secondary-foreground hover:bg-accent"
                    )}
                  >
                    {s}
                    <span className="ml-1 text-[10px] opacity-70">({dur}min)</span>
                  </button>
                );
              })}
            </div>
            {selectedServices.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-primary font-medium mt-1">
                <Clock className="h-3.5 w-3.5" />
                Duração total: {durationLabel}
              </div>
            )}
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Data</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                  <CalendarDays className="mr-2 h-4 w-4" />
                  {date ? format(date, "dd 'de' MMMM, yyyy", { locale: ptBR }) : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => { setDate(d); setTime(""); }}
                  disabled={(d) =>
                    d < new Date(new Date().setHours(0, 0, 0, 0)) ||
                    (settings ? !settings.workDays.includes(d.getDay()) : false)
                  }
                  locale={ptBR}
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
                {selectedServices.length > 0 && (
                  <span className="text-muted-foreground text-xs ml-1">(ocupa {durationLabel})</span>
                )}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {availableSlots.map((slot) => {
                  const isSelected = time === slot;
                  const isCovered = !isSelected && coveredSlots.has(slot);
                  const isBooked = bookedTimes.includes(slot);

                  return (
                    <button
                      key={slot}
                      disabled={isBooked}
                      onClick={() => {
                        if (isBooked) {
                          toast.error("Horário indisponível", { description: "Este horário já foi preenchido." });
                          return;
                        }
                        setTime(slot);
                      }}
                      className={cn(
                        "rounded-lg py-2 text-sm font-medium transition-all relative",
                        isBooked
                          ? "bg-muted text-muted-foreground/50 opacity-60 cursor-not-allowed line-through"
                          : isSelected
                          ? "gradient-primary text-primary-foreground shadow-sm"
                          : isCovered
                          ? "bg-primary/15 text-primary border border-primary/30 ring-1 ring-primary/20"
                          : "bg-secondary text-secondary-foreground hover:bg-accent"
                      )}
                    >
                      {slot}
                      {isCovered && !isBooked && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
              {time && totalDuration > 30 && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Horário ocupado: {time} até{" "}
                  {(() => {
                    const [h, m] = time.split(":").map(Number);
                    const end = addMinutes(new Date(2000, 0, 1, h, m), totalDuration);
                    return format(end, "HH:mm");
                  })()}
                </p>
              )}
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

      {/* Modal de Sucesso com WhatsApp */}
      <Dialog open={successModalOpen} onOpenChange={(open) => { if (!open) handleCloseModal(); }}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader className="items-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-2">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <DialogTitle className="text-xl">Agendamento Confirmado!</DialogTitle>
            <DialogDescription>
              {name}, seu horário está reservado para{" "}
              <span className="font-semibold text-foreground">
                {date && format(date, "dd/MM/yyyy")} às {time}
              </span>.
              <br />
              Duração: {durationLabel}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 mt-4">
            {whatsappLink && (
              <Button
                onClick={handleWhatsAppAndClose}
                className="w-full h-12 text-base font-semibold bg-green-500 hover:bg-green-600 text-white"
              >
                <MessageCircle className="mr-2 h-5 w-5" />
                Enviar Mensagem via WhatsApp
              </Button>
            )}
            <Button variant="outline" onClick={handleCloseModal}>
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}