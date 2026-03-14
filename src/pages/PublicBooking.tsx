import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarDays, Clock, Check, MapPin, Instagram, MessageCircle,
  ChevronLeft, ChevronRight, Sparkles, Zap, AlertCircle, Image as ImageIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { getBranchConfig } from "@/lib/branches";
import { TIME_SLOTS } from "@/lib/appointments";
import { joinWaitlist } from "@/lib/waitlist";

interface ProfileData {
  user_id: string;
  business_name: string;
  whatsapp_number: string;
  branch_type: string;
  custom_branch_data: Record<string, any> | null;
  work_days: number[];
  work_start_time: string;
  work_end_time: string;
  username: string;
  portfolio_images?: string[];
  instagram_url?: string;
  maps_url?: string;
  description?: string;
}

type Step = "services" | "calendar" | "form" | "confirmation";

export default function PublicBooking() {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [step, setStep] = useState<Step>("services");
  const [selectedService, setSelectedService] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);
  const [cancelledTodaySlots, setCancelledTodaySlots] = useState<string[]>([]);
  const [dayFullyBooked, setDayFullyBooked] = useState(false);
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [confirmedData, setConfirmedData] = useState<any>(null);

  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (!username) return;
    supabase
      .from("profiles")
      .select("*")
      .eq("username", username)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setNotFound(true);
        } else {
          setProfile(data as ProfileData);
        }
        setLoading(false);
      });
  }, [username]);

  const branchConfig = profile
    ? getBranchConfig(profile.branch_type, profile.custom_branch_data)
    : null;

  const services = (() => {
    if (!profile) return [];
    const customData = profile.custom_branch_data as Record<string, any> | null;
    if (customData?.services && Array.isArray(customData.services) && customData.services.length > 0) {
      return customData.services as string[];
    }
    return branchConfig?.services || [];
  })();

  const availableSlots = profile
    ? TIME_SLOTS.filter((slot) => {
        if (slot < profile.work_start_time || slot >= profile.work_end_time) return false;
        return true;
      })
    : [];

  useEffect(() => {
    if (!profile || !selectedDate) return;
    const dateStr = format(selectedDate, "yyyy-MM-dd");

    // Fetch booked times
    supabase
      .from("appointments")
      .select("time")
      .eq("user_id", profile.user_id)
      .eq("date", dateStr)
      .eq("status", "confirmed")
      .then(({ data }) => {
        const booked = (data || []).map((r: any) => r.time);
        setBookedTimes(booked);

        const freeSlots = availableSlots.filter(
          (s) => !booked.includes(s) && (selectedDate ? profile.work_days.includes(selectedDate.getDay()) : true)
        );
        setDayFullyBooked(freeSlots.length === 0);
      });

    // Fetch cancelled today slots (smart vacancy)
    const today = format(new Date(), "yyyy-MM-dd");
    if (dateStr === today) {
      supabase
        .from("appointments")
        .select("time")
        .eq("user_id", profile.user_id)
        .eq("date", dateStr)
        .eq("status", "cancelled")
        .then(({ data }) => {
          setCancelledTodaySlots((data || []).map((r: any) => r.time));
        });
    } else {
      setCancelledTodaySlots([]);
    }
  }, [profile, selectedDate]);

  const handleConfirm = async () => {
    if (!profile || !selectedDate || !selectedTime || !clientName.trim() || !clientPhone.trim()) return;

    const { error } = await supabase.from("appointments").insert({
      user_id: profile.user_id,
      client_name: clientName.trim(),
      client_phone: clientPhone.trim(),
      service: selectedService,
      date: format(selectedDate, "yyyy-MM-dd"),
      time: selectedTime,
      is_new: true,
      status: "confirmed",
    });

    if (error) {
      console.error("Error booking:", error);
      return;
    }

    setConfirmedData({
      service: selectedService,
      date: format(selectedDate, "dd 'de' MMMM, yyyy", { locale: ptBR }),
      time: selectedTime,
      name: clientName.trim(),
    });
    setStep("confirmation");
  };

  const handleJoinWaitlist = async () => {
    if (!profile || !selectedDate || !clientName.trim() || !clientPhone.trim()) return;
    await joinWaitlist(
      profile.user_id,
      clientName.trim(),
      clientPhone.trim(),
      format(selectedDate, "yyyy-MM-dd")
    );
    setWaitlistJoined(true);
  };

  const googleCalendarUrl = () => {
    if (!confirmedData || !selectedDate) return "#";
    const dateStr = format(selectedDate, "yyyyMMdd");
    const timeClean = selectedTime.replace(":", "");
    const start = `${dateStr}T${timeClean}00`;
    const endHour = String(Number(selectedTime.split(":")[0]) + 1).padStart(2, "0");
    const end = `${dateStr}T${endHour}${selectedTime.split(":")[1]}00`;
    const title = encodeURIComponent(`${confirmedData.service} - ${profile?.business_name}`);
    return `https://calendar.google.com/calendar/event?action=TEMPLATE&text=${title}&dates=${start}/${end}`;
  };

  // Calendar helper
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth };
  };

  const { firstDay, daysInMonth } = getDaysInMonth(currentMonth);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
          <h1 className="text-xl font-bold text-foreground">Página não encontrada</h1>
          <p className="text-sm text-muted-foreground">Este profissional não existe ou não tem uma página pública.</p>
        </div>
      </div>
    );
  }

  // ── Confirmation ──
  if (step === "confirmation" && confirmedData) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-sm w-full text-center space-y-6">
            <div className="mx-auto w-20 h-20 rounded-full gradient-primary flex items-center justify-center shadow-lg">
              <Check className="h-10 w-10 text-primary-foreground" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">Agendamento Confirmado!</h1>
              <p className="text-muted-foreground text-sm">
                {confirmedData.name}, seu horário está reservado para{" "}
                <span className="font-semibold text-foreground">
                  {confirmedData.date} às {confirmedData.time}
                </span>.
              </p>
              <p className="text-muted-foreground text-sm">
                Serviço: <span className="font-semibold text-foreground">{confirmedData.service}</span>
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Button asChild className="gradient-primary">
                <a href={googleCalendarUrl()} target="_blank" rel="noopener noreferrer">
                  <CalendarDays className="h-4 w-4 mr-2" />
                  Adicionar ao Google Agenda
                </a>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setStep("services");
                  setSelectedService("");
                  setSelectedDate(null);
                  setSelectedTime("");
                  setClientName("");
                  setClientPhone("");
                  setConfirmedData(null);
                }}
              >
                Voltar ao site
              </Button>
            </div>
          </div>
        </div>
        <footer className="text-center py-4 text-xs text-muted-foreground">
          Tecnologia AgendaPop ⚡
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="gradient-primary px-4 pb-8 pt-8 text-center">
        <div className="mx-auto max-w-lg">
          <div className="w-16 h-16 rounded-2xl bg-primary-foreground/20 flex items-center justify-center mx-auto mb-3">
            {branchConfig?.icon && <branchConfig.icon className="h-8 w-8 text-primary-foreground" />}
          </div>
          <h1 className="text-xl font-bold text-primary-foreground">{profile?.business_name || username}</h1>
          {profile?.description && (
            <p className="text-primary-foreground/70 text-sm mt-1 max-w-xs mx-auto">{profile.description}</p>
          )}
          {!profile?.description && (
            <p className="text-primary-foreground/70 text-sm mt-1">Agende seu horário</p>
          )}

          {/* Social buttons */}
          <div className="flex justify-center gap-3 mt-4">
            {profile?.instagram_url && (
              <a href={profile.instagram_url} target="_blank" rel="noopener noreferrer"
                className="rounded-full bg-primary-foreground/20 p-2.5 hover:bg-primary-foreground/30 transition-colors">
                <Instagram className="h-4 w-4 text-primary-foreground" />
              </a>
            )}
            {profile?.whatsapp_number && (
              <a href={`https://wa.me/55${profile.whatsapp_number}`} target="_blank" rel="noopener noreferrer"
                className="rounded-full bg-primary-foreground/20 p-2.5 hover:bg-primary-foreground/30 transition-colors">
                <MessageCircle className="h-4 w-4 text-primary-foreground" />
              </a>
            )}
            {profile?.maps_url && (
              <a href={profile.maps_url} target="_blank" rel="noopener noreferrer"
                className="rounded-full bg-primary-foreground/20 p-2.5 hover:bg-primary-foreground/30 transition-colors">
                <MapPin className="h-4 w-4 text-primary-foreground" />
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg w-full px-4 -mt-4 pb-8 flex-1 space-y-5">
        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {(["services", "calendar", "form"] as Step[]).map((s, i) => (
            <div
              key={s}
              className={cn(
                "h-2 rounded-full transition-all",
                (["services", "calendar", "form"] as Step[]).indexOf(step) >= i
                  ? "bg-primary w-8"
                  : "bg-muted w-6"
              )}
            />
          ))}
        </div>

        {/* Step: Services */}
        {step === "services" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Escolha o serviço
              </h2>
              <div className="space-y-2">
                {services.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedService(s)}
                    className={cn(
                      "w-full rounded-xl p-4 text-left transition-all",
                      selectedService === s
                        ? "bg-primary/10 ring-2 ring-primary"
                        : "bg-secondary hover:bg-accent"
                    )}
                  >
                    <p className={cn("font-semibold text-sm", selectedService === s ? "text-primary" : "text-foreground")}>
                      {s}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Portfolio */}
            {profile?.portfolio_images && profile.portfolio_images.length > 0 && (
              <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  Portfólio
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  {profile.portfolio_images.map((img, i) => (
                    <div key={i} className="aspect-square rounded-xl overflow-hidden bg-muted">
                      <img src={img} alt={`Trabalho ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button
              className="w-full gradient-primary h-12 text-base font-semibold shadow-md"
              disabled={!selectedService}
              onClick={() => setStep("calendar")}
            >
              Próximo
            </Button>
          </div>
        )}

        {/* Step: Calendar */}
        {step === "calendar" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                Escolha a data
              </h2>

              {/* Month navigation */}
              <div className="flex items-center justify-between">
                <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}>
                  <ChevronLeft className="h-5 w-5 text-muted-foreground" />
                </button>
                <span className="text-sm font-semibold text-foreground capitalize">
                  {format(currentMonth, "MMMM yyyy", { locale: ptBR })}
                </span>
                <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              {/* Day labels */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
                  <span key={d} className="text-[10px] font-semibold text-muted-foreground py-1">{d}</span>
                ))}
                {Array.from({ length: firstDay }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                  const isPast = date < today;
                  const isWorkDay = profile ? profile.work_days.includes(date.getDay()) : true;
                  const isDisabled = isPast || !isWorkDay;
                  const isSelected = selectedDate && format(selectedDate, "yyyy-MM-dd") === format(date, "yyyy-MM-dd");

                  return (
                    <button
                      key={day}
                      disabled={isDisabled}
                      onClick={() => {
                        setSelectedDate(date);
                        setSelectedTime("");
                        setWaitlistJoined(false);
                      }}
                      className={cn(
                        "aspect-square rounded-lg text-sm font-medium transition-all flex items-center justify-center",
                        isDisabled
                          ? "text-muted-foreground/30 cursor-not-allowed"
                          : isSelected
                          ? "gradient-primary text-primary-foreground shadow-sm"
                          : "hover:bg-accent text-foreground"
                      )}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time slots */}
            {selectedDate && (
              <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Horários disponíveis
                </h2>

                {/* Smart vacancy alert */}
                {cancelledTodaySlots.length > 0 && (
                  <div className="rounded-xl bg-warning/10 border border-warning/30 p-3 flex items-center gap-2">
                    <Zap className="h-4 w-4 text-warning shrink-0" />
                    <p className="text-xs font-medium text-foreground">
                      Novo horário disponível HOJE!
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-4 gap-2">
                  {availableSlots.map((slot) => {
                    const booked = bookedTimes.includes(slot);
                    const isCancelledSlot = cancelledTodaySlots.includes(slot) && !booked;
                    return (
                      <button
                        key={slot}
                        disabled={booked}
                        onClick={() => setSelectedTime(slot)}
                        className={cn(
                          "rounded-lg py-2.5 text-sm font-medium transition-all relative",
                          booked
                            ? "bg-muted text-muted-foreground/40 cursor-not-allowed line-through"
                            : selectedTime === slot
                            ? "gradient-primary text-primary-foreground shadow-sm"
                            : isCancelledSlot
                            ? "bg-warning/10 text-warning ring-1 ring-warning/30 hover:bg-warning/20"
                            : "bg-secondary text-secondary-foreground hover:bg-accent"
                        )}
                      >
                        {slot}
                        {isCancelledSlot && (
                          <Zap className="absolute -top-1 -right-1 h-3 w-3 text-warning" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Waitlist */}
                {dayFullyBooked && !waitlistJoined && (
                  <div className="rounded-xl bg-muted/50 p-4 text-center space-y-2">
                    <p className="text-sm text-muted-foreground">Todos os horários estão ocupados neste dia.</p>
                    <div className="space-y-2">
                      <Input
                        placeholder="Seu nome"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        maxLength={100}
                      />
                      <Input
                        placeholder="Seu WhatsApp"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        maxLength={20}
                      />
                      <Button
                        variant="outline"
                        className="w-full"
                        disabled={!clientName.trim() || !clientPhone.trim()}
                        onClick={handleJoinWaitlist}
                      >
                        Entrar na fila de espera
                      </Button>
                    </div>
                  </div>
                )}
                {waitlistJoined && (
                  <div className="rounded-xl bg-success/10 border border-success/30 p-3 text-center">
                    <p className="text-sm font-medium text-success">
                      Você entrou na fila de espera! Será notificado se um horário abrir.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep("services")}>
                <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
              </Button>
              <Button
                className="flex-1 gradient-primary font-semibold"
                disabled={!selectedDate || !selectedTime}
                onClick={() => setStep("form")}
              >
                Próximo
              </Button>
            </div>
          </div>
        )}

        {/* Step: Client Form */}
        {step === "form" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" />
                Seus dados
              </h2>

              {/* Summary */}
              <div className="rounded-xl bg-secondary/50 p-3 space-y-1">
                <p className="text-xs text-muted-foreground">Resumo do agendamento:</p>
                <p className="text-sm font-semibold text-foreground">{selectedService}</p>
                <p className="text-sm text-foreground">
                  {selectedDate && format(selectedDate, "dd 'de' MMMM", { locale: ptBR })} às {selectedTime}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Nome</label>
                <Input
                  placeholder="Seu nome completo"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  maxLength={100}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">WhatsApp</label>
                <Input
                  placeholder="(11) 99999-9999"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  maxLength={20}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep("calendar")}>
                <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
              </Button>
              <Button
                className="flex-1 gradient-primary font-semibold"
                disabled={!clientName.trim() || !clientPhone.trim()}
                onClick={handleConfirm}
              >
                <Check className="h-4 w-4 mr-1" /> Confirmar
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-muted-foreground border-t border-border">
        Tecnologia AgendaPop ⚡
      </footer>
    </div>
  );
}
