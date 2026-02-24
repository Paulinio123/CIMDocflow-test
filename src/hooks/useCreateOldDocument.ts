import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useCreateOldDocument = () => {
  const createOldDocument = async (departmentName: string, daysAgo: number = 5) => {
    try {
      const { data, error } = await supabase.functions.invoke('create-old-document', {
        body: {
          departmentName,
          daysAgo
        }
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Old document created successfully in ${departmentName}`);
        return data;
      } else {
        throw new Error(data.error || 'Failed to create old document');
      }
    } catch (error) {
      console.error('Error creating old document:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create old document');
      throw error;
    }
  };

  return { createOldDocument };
};
