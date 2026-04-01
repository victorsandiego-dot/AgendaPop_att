import { useState, useEffect } from "react";
import { Download, X, Share, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
  const isInIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();

  useEffect(() => {
    if (isInIframe || isStandalone) return;
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [isInIframe, isStandalone]);

  if (isStandalone || isInIframe || dismissed) return null;

  const handleInstallAndroid = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setDismissed(true);
    setDeferredPrompt(null);
  };

  // Show nothing if no prompt available and not iOS
  if (!deferredPrompt && !isIOS) return null;

  return (
    <>
      <button
        onClick={() => isIOS ? setShowIOSGuide(true) : handleInstallAndroid()}
        className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground text-sm font-semibold shadow-gold transition-transform hover:scale-105 active:scale-95"
      >
        <Download className="h-4 w-4" />
        Instalar App
      </button>

      <button
        onClick={() => setDismissed(true)}
        className="fixed bottom-20 right-[148px] z-40 rounded-full bg-card border border-border p-2 text-muted-foreground hover:text-foreground transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      {/* iOS Guide Modal */}
      <Dialog open={showIOSGuide} onOpenChange={setShowIOSGuide}>
        <DialogContent className="max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground text-center">
              Instalar no iPhone
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">1</div>
              <div>
                <p className="text-sm font-semibold text-foreground">Toque no ícone de Compartilhar</p>
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                  O ícone <Share className="h-3.5 w-3.5 inline" /> na barra do Safari
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">2</div>
              <div>
                <p className="text-sm font-semibold text-foreground">Role para baixo e toque em</p>
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                  <Plus className="h-3.5 w-3.5 inline" /> "Adicionar à Tela de Início"
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">3</div>
              <div>
                <p className="text-sm font-semibold text-foreground">Toque em "Adicionar"</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pronto! O AgendaPop aparecerá na sua tela inicial
                </p>
              </div>
            </div>
          </div>
          <Button onClick={() => setShowIOSGuide(false)} className="w-full gradient-primary font-semibold">
            Entendi!
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
