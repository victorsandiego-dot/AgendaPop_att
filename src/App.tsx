import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getSelectedBranch } from "@/lib/branches";
import Dashboard from "./pages/Dashboard";
import BookingForm from "./pages/BookingForm";
import Settings from "./pages/Settings";
import Subscription from "./pages/Subscription";
import Onboarding from "./pages/Onboarding";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function RequireBranch({ children }: { children: React.ReactNode }) {
  const branch = getSelectedBranch();
  if (!branch) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/" element={<RequireBranch><Dashboard /></RequireBranch>} />
          <Route path="/agendar" element={<RequireBranch><BookingForm /></RequireBranch>} />
          <Route path="/configuracoes" element={<RequireBranch><Settings /></RequireBranch>} />
          <Route path="/assinatura" element={<RequireBranch><Subscription /></RequireBranch>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
