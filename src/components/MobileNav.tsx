import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Menu, Settings, LogOut, Home, X } from "lucide-react";
import { AdviceNotificationBell } from "@/components/AdviceNotificationBell";
import { CompanySwitcher } from "@/components/CompanySwitcher";

interface MobileNavProps {
  showBackButton?: boolean;
  backPath?: string;
}

export const MobileNav = ({ showBackButton = false, backPath = "/" }: MobileNavProps) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { signOut, user } = useAuth();

  const handleNavigate = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[280px] sm:w-[320px]">
        <SheetHeader className="text-left">
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <div className="mt-6 space-y-6">
          {/* User Info */}
          <div className="space-y-1 pb-4 border-b">
            <p className="text-sm text-muted-foreground">Welcome back,</p>
            <p className="font-semibold truncate">{user?.email}</p>
          </div>

          {/* Company Switcher */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Company</p>
            <CompanySwitcher />
          </div>

          {/* Navigation */}
          <div className="space-y-2">
            {showBackButton && (
              <Button
                variant="ghost"
                className="w-full justify-start gap-3"
                onClick={() => handleNavigate(backPath)}
              >
                <Home className="h-5 w-5" />
                Home
              </Button>
            )}
            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={() => handleNavigate('/settings')}
            >
              <Settings className="h-5 w-5" />
              Settings
            </Button>
          </div>

          {/* Logout */}
          <div className="pt-4 border-t">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => {
                signOut();
                setOpen(false);
              }}
            >
              <LogOut className="h-5 w-5" />
              Logout
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
