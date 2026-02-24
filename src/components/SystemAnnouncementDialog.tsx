import { useState, useEffect } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, Mail } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const TARGET_USER_IDS = [
  "eb4c69fe-b621-4af8-b550-d56ccd517132", // Pierre Ruiter
  "f11c51b3-f02f-43ea-80e4-a0ce60b8fd7b", // Paul (paul@kcnl.eu)
];
const ANNOUNCEMENT_KEY = "announcement_dismissed_export_fix_2026_02";

export const SystemAnnouncementDialog = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  // Announcement disabled - no longer needed
  // useEffect(() => {
  //   if (user?.id && TARGET_USER_IDS.includes(user.id)) {
  //     const dismissed = localStorage.getItem(ANNOUNCEMENT_KEY);
  //     if (!dismissed) {
  //       setOpen(true);
  //     }
  //   }
  // }, [user?.id]);

  const handleDismiss = () => {
    localStorage.setItem(ANNOUNCEMENT_KEY, new Date().toISOString());
    setOpen(false);
  };

  if (!user?.id || !TARGET_USER_IDS.includes(user.id)) return null;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle className="h-5 w-5 text-primary" />
            </div>
            <AlertDialogTitle className="text-xl">
              Systeemupdate uitgevoerd
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription asChild>
            <div className="space-y-4 text-sm leading-relaxed">
              <p>
                Beste Pierre,
              </p>
              <p>
                Wij willen u informeren dat er een update is doorgevoerd waarmee de volgende problemen zijn verholpen:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-foreground/80">
                <li>
                  <strong>Sessie-stabiliteit</strong> — U wordt niet langer onverwacht uitgelogd na het verwerken van meerdere facturen.
                </li>
                <li>
                  <strong>Export naar Docflowuit</strong> — De export van afgeronde documenten functioneert weer correct en alle eerder vastgelopen documenten zijn opnieuw verwerkt.
                </li>
              </ul>
              <p>
                Wij verzoeken u vriendelijk om in de gaten te houden of het uitlogprobleem zich nog voordoet. Mocht dit het geval zijn, of heeft u andere vragen, dan kunt u contact met ons opnemen via:
              </p>
              <div className="flex items-center gap-2 p-3 rounded-md bg-muted">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a
                  href="mailto:helpdesk@kcnl.eu"
                  className="font-medium text-primary hover:underline"
                >
                  helpdesk@kcnl.eu
                </a>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button onClick={handleDismiss} className="w-full sm:w-auto">
            Begrepen, sluiten
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
