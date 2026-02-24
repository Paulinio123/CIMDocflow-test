import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "./useCompany";

export interface CompanySettings {
  showDeclineButton?: boolean;
}

export const useCompanySettings = () => {
  const { companyId } = useCompany();
  const [settings, setSettings] = useState<CompanySettings>({});
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    if (!companyId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('companies')
        .select('settings')
        .eq('id', companyId)
        .single();

      if (error) throw error;

      const companySettings = (data?.settings as CompanySettings) || {};
      // Default to showing decline button if not set
      if (companySettings.showDeclineButton === undefined) {
        companySettings.showDeclineButton = true;
      }
      setSettings(companySettings);
    } catch (error) {
      console.error('Error fetching company settings:', error);
      setSettings({ showDeclineButton: true });
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (newSettings: Partial<CompanySettings>) => {
    if (!companyId) return false;

    try {
      const updatedSettings = { ...settings, ...newSettings };
      
      const { error } = await supabase
        .from('companies')
        .update({ settings: updatedSettings })
        .eq('id', companyId);

      if (error) throw error;

      setSettings(updatedSettings);
      return true;
    } catch (error) {
      console.error('Error updating company settings:', error);
      return false;
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [companyId]);

  return {
    settings,
    loading,
    updateSettings,
    refreshSettings: fetchSettings,
  };
};
