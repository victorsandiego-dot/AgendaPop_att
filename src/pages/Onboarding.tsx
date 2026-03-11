import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BRANCHES, setSelectedBranch, type BranchType } from "@/lib/branches";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Onboarding() {
  const [selected, setSelected] = useState<BranchType | null>(null);
  const navigate = useNavigate();

  const handleContinue = () => {
    if (!selected) return;
    setSelectedBranch(selected);
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="gradient-primary px-6 pt-12 pb-16 text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-primary-foreground/15 flex items-center justify-center mb-4">
          <Sparkles className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-primary-foreground mb-2">
          Agenda Inteligente
        </h1>
        <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto">
          Escolha seu ramo de atuação para personalizar sua experiência
        </p>
      </div>

      {/* Branch selection */}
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
                    {branch.services.slice(0, 3).join(", ")}...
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
          Começar
        </Button>
      </main>
    </div>
  );
}
