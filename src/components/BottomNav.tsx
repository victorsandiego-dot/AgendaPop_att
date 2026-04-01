import { CalendarDays, Users, TrendingUp, User } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { key: "agenda", label: "Agenda", icon: CalendarDays, path: "/" },
  { key: "clientes", label: "Clientes", icon: Users, path: "/?tab=clientes" },
  { key: "financeiro", label: "Financeiro", icon: TrendingUp, path: "/?tab=resumo" },
  { key: "perfil", label: "Perfil", icon: User, path: "/configuracoes" },
] as const;

interface BottomNavProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveKey = () => {
    if (location.pathname === "/configuracoes") return "perfil";
    if (activeTab === "clientes") return "clientes";
    if (activeTab === "resumo") return "financeiro";
    return "agenda";
  };

  const current = getActiveKey();

  const handleClick = (item: typeof NAV_ITEMS[number]) => {
    if (item.key === "perfil") {
      navigate("/configuracoes");
      return;
    }
    if (location.pathname !== "/") {
      navigate(item.path);
      return;
    }
    const tabMap: Record<string, string> = {
      agenda: "agenda",
      clientes: "clientes",
      financeiro: "resumo",
    };
    onTabChange?.(tabMap[item.key] || "agenda");
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-lg safe-area-bottom">
      <div className="mx-auto max-w-lg flex">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = current === item.key;
          return (
            <button
              key={item.key}
              onClick={() => handleClick(item)}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-1 py-2.5 min-h-[56px] transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5", isActive && "drop-shadow-[0_0_6px_hsl(40_50%_55%/0.5)]")} />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
