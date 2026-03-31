import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BRANCHES, getBranchConfig, type BranchType, type BranchConfig } from "@/lib/branches";
import { saveSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { Plus, X, Check, ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import agendaPopIcon from "@/assets/agendapop-icon.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Step = "branch" | "services" | "custom" | "info";

export default function Onboarding() {
  const [selected, setSelected] = useState<BranchType | null>(null);
  const [step, setStep] = useState<Step>("branch");
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || '';

  // Services state
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [newService, setNewService] = useState("");

  // Custom branch state
  const [customName, setCustomName] = useState("");
  const [customExtraLabel, setCustomExtraLabel] = useState("");
  const [customExtraPlaceholder, setCustomExtraPlaceholder] = useState("");

  // Business info state
  const [businessName, setBusinessName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [username, setUsername] = useState("");

  const branchConfig = selected && selected !== "outros"
    ? BRANCHES.find(b => b.id === selected)
    : null;

  const handleBranchSelect = (id: BranchType) => {
    setSelected(id);
    if (id !== "outros") {
      const branch = BRANCHES.find(b => b.id === id);
      setSelectedServices(branch?.services || []);
    } else {
      setSelectedServices([]);
    }
  };

  const handleBranchContinue = () => {
    if (!selected) return;
    if (selected === "outros") {
      setStep("custom");
    } else {
      setStep("services");
    }
  };

  const toggleService = (service: string) => {
    setSelectedServices(prev =>
      prev.includes(service) ? prev.filter(s => s !== service) : [...prev, service]
    );
  };

  const addService = () => {
    const s = newService.trim();
    if (s && !selectedServices.includes(s)) {
      setSelectedServices(prev => [...prev, s]);
      setNewService("");
    }
  };

  const removeService = (service: string) => {
    setSelectedServices(prev => prev.filter(s => s !== service));
  };

  const handleFinish = async () => {
    if (!userId) return;

    const isCustom = selected === "outros";
    const branchType = isCustom ? "outros" : selected!;

    const customBranchData = isCustom
      ? {
          branchName: customName.trim(),
          services: selectedServices,
          extraFieldLabel: customExtraLabel.trim(),
          extraFieldPlaceholder: customExtraPlaceholder.trim(),
        }
      : {
          services: selectedServices,
        };

    await saveSettings(userId, {
      branchType,
      customBranchData: customBranchData as Record<string, any>,
      businessName: businessName.trim(),
      whatsappNumber: whatsappNumber.replace(/\D/g, ""),
      username: username.trim() || null,
    });

    navigate("/");
  };

  const stepIndicator = (currentStep: Step) => {
    const steps: Step[] = selected === "outros"
      ? ["branch", "custom", "services", "info"]
      : ["branch", "services", "info"];
    const currentIndex = steps.indexOf(currentStep);
    return (
      <div className="flex items-center justify-center gap-2 mb-6">
        {steps.map((s, i) => (
          <div
            key={s}
            className={cn(
              "h-2 rounded-full transition-all",
              i <= currentIndex ? "bg-primary-foreground w-8" : "bg-primary-foreground/30 w-6"
            )}
          />
        ))}
      </div>
    );
  };

  // ── Step: Custom Branch ──
  if (step === "custom") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="gradient-primary px-6 pt-10 pb-14 text-center">
          {stepIndicator("custom")}
          <h1 className="text-2xl font-bold text-primary-foreground mb-2">Personalizar Ramo</h1>
          <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
            Configure seu ramo de atuação do zero
          </p>
        </div>

        <main className="mx-auto max-w-lg w-full px-4 -mt-8 pb-8 flex-1 space-y-5">
          <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Nome do seu Ramo *</label>
              <Input
                placeholder="Ex: Tatuagem, Fotografia, Diarista..."
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                maxLength={50}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Campo Extra para Agendamento</label>
              <p className="text-xs text-muted-foreground">
                Adicione um campo personalizado que aparecerá no formulário de agendamento
              </p>
              <Input
                placeholder="Ex: Estilo preferido, Local do serviço..."
                value={customExtraLabel}
                onChange={(e) => setCustomExtraLabel(e.target.value)}
                maxLength={50}
              />
              {customExtraLabel && (
                <Input
                  placeholder="Texto de exemplo para o campo"
                  value={customExtraPlaceholder}
                  onChange={(e) => setCustomExtraPlaceholder(e.target.value)}
                  maxLength={80}
                  className="mt-1.5"
                />
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep("branch")}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
            </Button>
            <Button
              className="flex-1 gradient-primary font-semibold"
              disabled={!customName.trim()}
              onClick={() => setStep("services")}
            >
              Próximo <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </main>
      </div>
    );
  }

  // ── Step: Services ──
  if (step === "services") {
    const suggestedServices = selected !== "outros"
      ? BRANCHES.find(b => b.id === selected)?.services || []
      : [];
    const extraFieldLabel = selected !== "outros"
      ? BRANCHES.find(b => b.id === selected)?.extraFieldLabel || ""
      : customExtraLabel;

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="gradient-primary px-6 pt-10 pb-14 text-center">
          {stepIndicator("services")}
          <h1 className="text-2xl font-bold text-primary-foreground mb-2">Seus Serviços</h1>
          <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
            Selecione ou adicione os serviços que você oferece
          </p>
        </div>

        <main className="mx-auto max-w-lg w-full px-4 -mt-8 pb-8 flex-1 space-y-5">
          {/* Suggested services */}
          {suggestedServices.length > 0 && (
            <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
              <p className="text-sm font-semibold text-foreground">Serviços Sugeridos</p>
              <div className="flex flex-wrap gap-2">
                {suggestedServices.map((service) => {
                  const isActive = selectedServices.includes(service);
                  return (
                    <button
                      key={service}
                      onClick={() => toggleService(service)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-secondary text-secondary-foreground hover:bg-accent"
                      )}
                    >
                      {isActive && <Check className="h-3.5 w-3.5" />}
                      {service}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom services */}
          <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
            <p className="text-sm font-semibold text-foreground">
              {suggestedServices.length > 0 ? "Adicionar Serviço Personalizado" : "Seus Serviços"}
            </p>
            <div className="flex gap-2">
              <Input
                placeholder="Nome do serviço"
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                maxLength={50}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addService())}
              />
              <Button type="button" size="sm" onClick={addService} className="gradient-primary px-3 shrink-0">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {/* All selected services */}
            {selectedServices.length > 0 && (
              <div className="space-y-1.5 mt-3">
                <p className="text-xs text-muted-foreground font-medium">
                  {selectedServices.length} serviço{selectedServices.length !== 1 ? "s" : ""} selecionado{selectedServices.length !== 1 ? "s" : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedServices.map((s) => (
                    <span
                      key={s}
                      className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary"
                    >
                      {s}
                      <button
                        onClick={() => removeService(s)}
                        className="text-primary/50 hover:text-destructive ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Extra field preview */}
          {extraFieldLabel && (
            <div className="rounded-2xl bg-card p-5 shadow-card space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold text-foreground">Campo Extra</p>
              </div>
              <p className="text-xs text-muted-foreground">
                Este campo aparecerá no formulário de agendamento:
              </p>
              <div className="rounded-lg bg-secondary/50 p-3">
                <p className="text-sm font-medium text-foreground">{extraFieldLabel}</p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setStep(selected === "outros" ? "custom" : "branch")}
            >
              <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
            </Button>
            <Button
              className="flex-1 gradient-primary font-semibold"
              disabled={selectedServices.length === 0}
              onClick={() => setStep("info")}
            >
              Próximo <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </main>
      </div>
    );
  }

  // ── Step: Business Info ──
  if (step === "info") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="gradient-primary px-6 pt-10 pb-14 text-center">
          {stepIndicator("info")}
          <h1 className="text-2xl font-bold text-primary-foreground mb-2">Quase lá!</h1>
          <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
            Preencha seus dados para finalizar a configuração
          </p>
        </div>

        <main className="mx-auto max-w-lg w-full px-4 -mt-8 pb-8 flex-1 space-y-5">
          <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Nome do Negócio *</label>
              <Input
                placeholder="Ex: Barbearia do João, Studio Maria..."
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                maxLength={100}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">WhatsApp (com DDD)</label>
              <Input
                placeholder="11999999999"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ""))}
                maxLength={13}
              />
              <p className="text-[11px] text-muted-foreground">
                Usado para enviar lembretes aos clientes
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Link Público (opcional)</label>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                agendapop.app/agendar/<span className="text-primary font-medium">{username || "seu-nome"}</span>
              </div>
              <Input
                placeholder="ex: salao-da-maria"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                maxLength={30}
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep("services")}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
            </Button>
            <Button
              className="flex-1 gradient-primary font-semibold"
              disabled={!businessName.trim()}
              onClick={handleFinish}
            >
              <Sparkles className="h-4 w-4 mr-1" /> Começar!
            </Button>
          </div>
        </main>
      </div>
    );
  }

  // ── Step: Branch Selection ──
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="gradient-primary px-6 pt-10 pb-14 text-center">
        {stepIndicator("branch")}
        <img src={agendaPopIcon} alt="AgendaPop" className="mx-auto h-16 w-16 rounded-2xl mb-4" />
        <h1 className="text-2xl font-bold text-primary-foreground mb-2">Bem-vindo ao AgendaPop!</h1>
        <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
          Vamos configurar sua conta. Escolha seu ramo de atuação para personalizar a experiência.
        </p>
      </div>

      <main className="mx-auto max-w-lg w-full px-4 -mt-8 pb-8 flex-1">
        <div className="rounded-2xl bg-card p-5 shadow-card space-y-3">
          <h2 className="text-sm font-semibold text-foreground mb-1">Qual é o seu ramo?</h2>
          {BRANCHES.map((branch) => {
            const Icon = branch.icon;
            const isSelected = selected === branch.id;
            return (
              <button
                key={branch.id}
                onClick={() => handleBranchSelect(branch.id)}
                className={cn(
                  "w-full flex items-center gap-4 rounded-xl p-4 transition-all text-left",
                  isSelected
                    ? "bg-primary/10 ring-2 ring-primary shadow-sm"
                    : "bg-secondary hover:bg-accent"
                )}
              >
                <div
                  className={cn(
                    "flex items-center justify-center w-12 h-12 rounded-xl transition-colors",
                    isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className={cn("font-semibold text-sm", isSelected ? "text-primary" : "text-foreground")}>
                    {branch.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {branch.id === "outros"
                      ? "Crie seu próprio ramo personalizado"
                      : `${branch.services.slice(0, 3).join(", ")}...`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <Button
          className="w-full gradient-primary h-12 text-base font-semibold shadow-md mt-5"
          disabled={!selected}
          onClick={handleBranchContinue}
        >
          {selected === "outros" ? "Personalizar" : "Próximo"} <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </main>
    </div>
  );
}
