import { useState, useEffect } from "react";
import { useCompany } from "@/hooks/useCompany";
import { supabase } from "@/integrations/supabase/client";
import { Building2, ChevronDown, Check, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface Company {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

export const CompanySwitcher = () => {
  const { company, companyId, isSuperAdmin, switchCompany, loading: companyLoading } = useCompany();
  const { toast } = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (isSuperAdmin) {
      fetchCompanies();
    }
  }, [isSuperAdmin]);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('companies')
        .select('id, name, slug, is_active')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setCompanies(data || []);
    } catch (error) {
      console.error('Error fetching companies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchCompany = async (newCompanyId: string) => {
    if (newCompanyId === companyId) return;

    try {
      setSwitching(true);
      await switchCompany(newCompanyId);
      const selectedCompany = companies.find(c => c.id === newCompanyId);
      toast({
        title: "Bedrijf gewisseld",
        description: `Nu actief in ${selectedCompany?.name}`,
      });
    } catch (error) {
      console.error('Error switching company:', error);
      toast({
        title: "Fout",
        description: "Kon niet wisselen van bedrijf",
        variant: "destructive",
      });
    } finally {
      setSwitching(false);
    }
  };

  // Only show for super admins
  if (!isSuperAdmin) {
    // For non-super admins, just show current company name
    if (company) {
      return (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{company.name}</span>
        </div>
      );
    }
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          className="flex items-center gap-2 min-w-[200px] justify-between"
          disabled={switching || companyLoading}
        >
          <div className="flex items-center gap-2">
            {switching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Building2 className="h-4 w-4" />
            )}
            <span className="truncate max-w-[150px]">
              {company?.name || "Selecteer bedrijf"}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[250px]">
        <DropdownMenuLabel className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">Super Admin</Badge>
          Wissel bedrijf
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        ) : companies.length === 0 ? (
          <div className="py-4 text-center text-sm text-muted-foreground">
            Geen bedrijven gevonden
          </div>
        ) : (
          companies.map((comp) => (
            <DropdownMenuItem
              key={comp.id}
              onClick={() => handleSwitchCompany(comp.id)}
              className="flex items-center justify-between cursor-pointer"
            >
              <span className="truncate">{comp.name}</span>
              {comp.id === companyId && (
                <Check className="h-4 w-4 text-primary" />
              )}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
