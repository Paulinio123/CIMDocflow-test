import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useCompany } from "@/hooks/useCompany";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { CompanySwitcher } from "@/components/CompanySwitcher";
import { NotificationBell } from "@/components/NotificationBell";
import { MobileNav } from "@/components/MobileNav";
import { Settings, LogOut, Home } from "lucide-react";
import defaultLogoWhite from "@/assets/logo-cimonline-white.png";
import defaultLogoBlack from "@/assets/logo-cimonline-black.png";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  backPath?: string;
  children?: React.ReactNode;
  className?: string;
}

export const AppHeader = ({
  title = "Document Workflow System",
  subtitle,
  showBackButton = false,
  backPath = "/",
  children,
  className
}: AppHeaderProps) => {
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { company } = useCompany();
  const { theme } = useTheme();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    loadUserLogo();
  }, [user]);

  const loadUserLogo = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('logo_url, updated_at')
        .eq('user_id', user.id)
        .single();
      if (error) throw error;
      if (data?.logo_url) {
        const bust = data?.updated_at ? new Date(data.updated_at).getTime() : Date.now();
        setLogoUrl(`${data.logo_url}?v=${bust}`);
      }
    } catch (error) {
      console.error('Error loading logo:', error);
    }
  };

  return (
    <div className="dashboard-card rounded-2xl p-4 md:p-6">
      <div className="flex justify-between items-center gap-4">
        {/* Logo and Company - always visible */}
        <div className="flex items-center gap-3 md:gap-6 min-w-0 flex-1">
          <img
            src={logoUrl || (theme === 'dark' ? defaultLogoWhite : defaultLogoBlack)}
            alt="Logo"
            className="h-8 md:h-12 max-w-[120px] md:max-w-[200px] w-auto object-contain flex-shrink-0"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              const fallback = theme === 'dark' ? defaultLogoWhite : defaultLogoBlack;
              if (img.src !== fallback) {
                img.src = fallback;
              }
            }}
          />
          <div className="hidden sm:block min-w-0">
            {subtitle ? (
              <p className="text-muted-foreground truncate">{subtitle}</p>
            ) : (
              <CompanySwitcher />
            )}
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-4">
          {children}
          <NotificationBell />
          {showBackButton && (
            <Button
              variant="outline"
              onClick={() => navigate(backPath)}
              className="flex items-center gap-2"
            >
              <Home className="h-4 w-4" />
              Home
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => navigate('/settings')}
            className="flex items-center gap-2"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Button>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Welcome back,</p>
            <p className="font-semibold text-lg truncate max-w-[200px]">{user?.email}</p>
          </div>
          <Button
            variant="outline"
            onClick={signOut}
            className="flex items-center gap-2 hover:bg-destructive hover:text-destructive-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Mobile Navigation */}
        <div className="flex md:hidden items-center gap-2">
          <NotificationBell />
          <MobileNav showBackButton={showBackButton} backPath={backPath} />
        </div>
      </div>
    </div>
  );
};