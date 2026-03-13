import { useState, useEffect } from "react";
import { ArrowLeft, Save, Building2, Phone, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getSettings, saveSettings, type ProfessionalSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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
  const { user } = useAuth();
  const userId = user?.id || '';
  const [settings, setSettingsState] = useState<ProfessionalSettings | null>(null);

  useEffect(() => {
    if (userId) {
      getSettings(userId).then(setSettingsState);
    }
  }, [userId]);

  if (!settings) return null;

  const toggleDay = (day: number) => {
    setSettingsState((s) => s ? ({
      ...s,
      workDays: s.workDays.includes(day)
        ? s.workDays.filter((d) => d !== day)
        : [...s.workDays, day].sort(),
    }) : s);
  };

  const handleSave = async () => {
    if (!userId || !settings) return;
    await saveSettings(userId, settings);
    toast({ title: "Configurações salvas!", description: "Suas preferências foram atualizadas." });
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

      <main className="mx-auto max-w-lg px-4 -mt-3 pb-8 space-y-5">
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Building2 className="h-4 w-4 text-primary" />
            Dados do Negócio
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Nome do Negócio</label>
            <Input
              placeholder="Ex: Barbearia do João"
              value={settings.businessName}
              onChange={(e) => setSettingsState((s) => s ? ({ ...s, businessName: e.target.value }) : s)}
              maxLength={100}
            />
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
            />
            <p className="text-[11px] text-muted-foreground">
              Usado nos links de lembrete enviados aos clientes.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-card p-5 shadow-card space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Clock className="h-4 w-4 text-primary" />
            Horário de Atendimento
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Dias de Atendimento</label>
            <div className="flex gap-1.5">
              {DAYS.map((day) => (
                <button
                  key={day.value}
                  onClick={() => toggleDay(day.value)}
                  className={cn(
                    "flex-1 rounded-lg py-2 text-xs font-semibold transition-all",
                    settings.workDays.includes(day.value)
                      ? "gradient-primary text-primary-foreground shadow-sm"
                      : "bg-secondary text-secondary-foreground hover:bg-accent"
                  )}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Início</label>
              <Input
                type="time"
                value={settings.workStartTime}
                onChange={(e) => setSettingsState((s) => s ? ({ ...s, workStartTime: e.target.value }) : s)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Fim</label>
              <Input
                type="time"
                value={settings.workEndTime}
                onChange={(e) => setSettingsState((s) => s ? ({ ...s, workEndTime: e.target.value }) : s)}
              />
            </div>
          </div>
        </div>

        <Button onClick={handleSave} className="w-full gradient-primary h-12 text-base font-semibold shadow-md">
          <Save className="h-4 w-4 mr-2" />
          Salvar Configurações
        </Button>
      </main>
    </div>
  );
}
