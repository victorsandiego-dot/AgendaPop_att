import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BRANCHES, getBranchConfig, type BranchType } from "@/lib/branches";
import { saveSettings } from "@/lib/settings";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { Plus, X } from "lucide-react";
import agendaPopIcon from "@/assets/agendapop-icon.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Onboarding() {
  const [selected, setSelected] = useState<BranchType | null>(null);
  const [step, setStep] = useState<"select" | "custom">("select");
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || '';

  const [customName, setCustomName] = useState("");
  const [customServices, setCustomServices] = useState<string[]>([]);
  const [newService, setNewService] = useState("");
  const [customExtraLabel, setCustomExtraLabel] = useState("");
  const [customExtraPlaceholder, setCustomExtraPlaceholder] = useState("");

  const handleContinue = async () => {
    if (!selected || !userId) return;
    if (selected === "outros") {
      setStep("custom");
      return;
    }
    await saveSettings(userId, { branchType: selected });
    navigate("/");
  };

  const handleCustomContinue = async () => {
    if (!customName.trim() || !userId) return;
    await saveSettings(userId, {
      branchType: "outros",
      customBranchData: {
        branchName: customName.trim(),
        services: customServices,
        extraFieldLabel: customExtraLabel.trim(),
        extraFieldPlaceholder: customExtraPlaceholder.trim(),
      },
    });
    navigate("/");
  };

  const addService = () => {
    const s = newService.trim();
    if (s && !customServices.includes(s)) {
      setCustomServices([...customServices, s]);
      setNewService("");
    }
  };

  if (step === "custom") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="gradient-primary px-6 pt-12 pb-16 text-center">
          <h1 className="text-2xl font-bold text-primary-foreground mb-2">Personalizar Ramo</h1>
          <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
            Configure seu ramo de atuação do zero
          </p>
        </div>

        <main className="mx-auto max-w-lg w-full px-4 -mt-8 pb-8 flex-1 space-y-5">
          <div className="rounded-2xl bg-card p-5 shadow-card space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Nome do seu Ramo</label>
              <Input placeholder="Ex: Tatuagem, Fotografia..." value={customName} onChange={(e) => setCustomName(e.target.value)} maxLength={50} />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Serviços Oferecidos</label>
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
              {customServices.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {customServices.map((s, i) => (
                    <span key={i} className="flex items-center gap-1 rounded-lg bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground">
                      {s}
                      <button onClick={() => setCustomServices(customServices.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Campo Extra (opcional)</label>
              <Input placeholder="Ex: Estilo preferido" value={customExtraLabel} onChange={(e) => setCustomExtraLabel(e.target.value)} maxLength={50} />
              {customExtraLabel && (
                <Input placeholder="Texto de exemplo para o campo" value={customExtraPlaceholder} onChange={(e) => setCustomExtraPlaceholder(e.target.value)} maxLength={80} className="mt-1.5" />
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep("select")}>Voltar</Button>
            <Button className="flex-1 gradient-primary font-semibold" disabled={!customName.trim()} onClick={handleCustomContinue}>Começar</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="gradient-primary px-6 pt-12 pb-16 text-center">
        <img src={agendaPopIcon} alt="AgendaPop" className="mx-auto h-16 w-16 rounded-2xl mb-4" />
        <h1 className="text-2xl font-bold text-primary-foreground mb-2">AgendaPop</h1>
        <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
          Escolha seu ramo de atuação para personalizar sua experiência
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
                onClick={() => setSelected(branch.id)}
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
          onClick={handleContinue}
        >
          {selected === "outros" ? "Personalizar" : "Começar"}
        </Button>
      </main>
    </div>
  );
}
