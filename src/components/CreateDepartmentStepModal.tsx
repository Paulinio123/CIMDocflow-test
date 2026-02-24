import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';
import { Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CreateDepartmentStepModalProps {
  workflowId: string;
  onClose: () => void;
  onSuccess: (department: any, step: any) => void;
}

interface Department {
  id: string;
  name: string;
  description: string | null;
}

export const CreateDepartmentStepModal = ({ workflowId, onClose, onSuccess }: CreateDepartmentStepModalProps) => {
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [usedDepartmentIds, setUsedDepartmentIds] = useState<string[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  
  const [formData, setFormData] = useState({
    stepName: '',
    stepDescription: '',
  });
  
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadDepartments();
    loadUsedDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('id, name, description')
        .eq('workflow_id', workflowId)
        .order('name');

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error('Error loading departments:', error);
      toast({
        title: "Error",
        description: "Failed to load departments",
        variant: "destructive",
      });
    } finally {
      setLoadingDepartments(false);
    }
  };

  const loadUsedDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('workflow_steps')
        .select('department_id')
        .eq('workflow_id', workflowId)
        .in('step_type', ['department', 'fallback'])
        .not('department_id', 'is', null);

      if (error) throw error;
      setUsedDepartmentIds((data || []).map(s => s.department_id!).filter(Boolean));
    } catch (error) {
      console.error('Error loading used departments:', error);
    }
  };

  const handleDepartmentSelect = (departmentId: string) => {
    setSelectedDepartmentId(departmentId);
    const department = departments.find(d => d.id === departmentId);
    if (department) {
      setFormData(prev => ({
        ...prev,
        stepName: department.name,
      }));
    }
  };

  const handleSubmit = async () => {
    if (!formData.stepName.trim() || !selectedDepartmentId) {
      return;
    }

    setLoading(true);
    try {
      // Get next step order
      const { data: existingSteps } = await supabase
        .from('workflow_steps')
        .select('step_order')
        .eq('workflow_id', workflowId);

      const maxOrder = existingSteps?.reduce((max, step) => Math.max(max, step.step_order), 0) || 0;
      const nextOrder = maxOrder + 1;

      // Create the workflow step with the selected department
      const { data: newStep, error: stepError } = await supabase
        .from('workflow_steps')
        .insert([{
          step_name: formData.stepName,
          description: formData.stepDescription || null,
          step_type: 'department',
          step_order: nextOrder,
          workflow_id: workflowId,
          sla_duration: null,
          department_id: selectedDepartmentId,
          requires_approval: true
        }])
        .select()
        .single();

      if (stepError) throw stepError;

      const selectedDepartment = departments.find(d => d.id === selectedDepartmentId);

      toast({
        title: "Success",
        description: `Step "${formData.stepName}" created successfully`,
      });

      onSuccess(selectedDepartment, newStep);
      onClose();
    } catch (error) {
      console.error('Error creating step:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create step",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = formData.stepName.trim() && selectedDepartmentId;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-[600px] max-h-[80vh] overflow-y-auto">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Add Department Step
          </h3>
          
          <div className="space-y-6">
            {/* Department Selection */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="department-select">Select Department *</Label>
                {loadingDepartments ? (
                  <div className="text-center py-4 text-muted-foreground">Loading departments...</div>
                ) : departments.filter(d => !usedDepartmentIds.includes(d.id)).length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    No available departments. All departments are already assigned to steps.
                  </div>
                ) : (
                  <Select value={selectedDepartmentId} onValueChange={handleDepartmentSelect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments
                        .filter(dept => !usedDepartmentIds.includes(dept.id))
                        .map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {/* Step Name */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="step-name">Step Name *</Label>
                <Input
                  id="step-name"
                  value={formData.stepName}
                  onChange={(e) => setFormData({ ...formData, stepName: e.target.value })}
                  placeholder="Enter step name"
                />
              </div>

              <div>
                <Label htmlFor="step-description">Step Description</Label>
                <Textarea
                  id="step-description"
                  value={formData.stepDescription}
                  onChange={(e) => setFormData({ ...formData, stepDescription: e.target.value })}
                  placeholder="Enter step description"
                  rows={2}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={!isFormValid || loading || loadingDepartments}
            >
              {loading ? 'Creating...' : 'Create Step'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};