import { Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  label: string;
}

export function PremiumLock({ label }: Props) {
  const navigate = useNavigate();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={() => navigate("/assinatura")}
          className="w-full flex items-center justify-start gap-2 rounded-md border border-input bg-muted px-3 py-2 text-sm font-medium text-muted-foreground cursor-pointer hover:bg-muted/80 transition-colors"
        >
          <Lock className="h-4 w-4" />
          {label}
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Disponível apenas no plano Pro</p>
      </TooltipContent>
    </Tooltip>
  );
}
