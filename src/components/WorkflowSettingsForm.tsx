import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Database } from '@/integrations/supabase/types';

type Department = Database['public']['Tables']['departments']['Row'];
type Workflow = Database['public']['Tables']['workflows']['Row'];
type WorkflowStep = Database['public']['Tables']['workflow_steps']['Row'];

interface WorkflowSettingsFormProps {
  workflowId: string;
  onBack?: () => void;
}

export function WorkflowSettingsForm({ workflowId, onBack }: WorkflowSettingsFormProps) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [selectedFallbackStepId, setSelectedFallbackStepId] = useState<string>('');
  const [selectedXmlFormat, setSelectedXmlFormat] = useState<string>('peppol');
  const [originalXmlFormat, setOriginalXmlFormat] = useState<string>('peppol');
  const [existingRulesCount, setExistingRulesCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadWorkflowData();
  }, [workflowId]);

  const loadWorkflowData = async () => {
    try {
      setLoading(true);

      // Load workflow details
      const { data: workflowData, error: workflowError } = await supabase
        .from('workflows')
        .select('*')
        .eq('id', workflowId)
        .single();

      if (workflowError) throw workflowError;
      setWorkflow(workflowData);
      setSelectedFallbackStepId(workflowData.fallback_step_id || '');
      const currentFormat = workflowData.xml_format || 'peppol';
      setSelectedXmlFormat(currentFormat);
      setOriginalXmlFormat(currentFormat);

      // Load only departments belonging to this workflow
      const { data: departmentsData, error: departmentsError } = await supabase
        .from('departments')
        .select('*')
        .eq('workflow_id', workflowId)
        .order('name');

      if (departmentsError) throw departmentsError;
      setDepartments(departmentsData || []);

      // Load workflow steps (for fallback step selection)
      const { data: stepsData, error: stepsError } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('workflow_id', workflowId)
        .order('step_order');

      if (stepsError) throw stepsError;
      setWorkflowSteps(stepsData || []);

      // Count existing rules for this workflow
      if (stepsData && stepsData.length > 0) {
        const stepIds = stepsData.map(step => step.id);
        const { count, error: rulesCountError } = await supabase
          .from('step_rules')
          .select('*', { count: 'exact', head: true })
          .in('step_id', stepIds);
        
        if (!rulesCountError && count !== null) {
          setExistingRulesCount(count);
        }
      }

    } catch (error) {
      console.error('Error loading workflow data:', error);
      toast({
        title: "Error",
        description: "Failed to load workflow settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);

      // Check if XML format has changed and there are existing rules
      if (selectedXmlFormat !== originalXmlFormat && existingRulesCount > 0) {
        toast({
          title: "Cannot Change Format",
          description: `This workflow has ${existingRulesCount} existing rule(s). Delete all rules before changing the XML format to prevent data inconsistency.`,
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from('workflows')
        .update({
          fallback_step_id: selectedFallbackStepId === "none" ? null : selectedFallbackStepId,
          xml_format: selectedXmlFormat,
          updated_at: new Date().toISOString()
        })
        .eq('id', workflowId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Workflow settings saved successfully",
      });

    } catch (error) {
      console.error('Error saving workflow settings:', error);
      toast({
        title: "Error",
        description: "Failed to save workflow settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center p-8">Loading...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Workflow Settings - {workflow?.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="xml-format">XML Format Type</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Select the XML format that this workflow will process. This determines which fields are available when creating rules.
            </p>
            <Select
              value={selectedXmlFormat}
              onValueChange={setSelectedXmlFormat}
              disabled={existingRulesCount > 0}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select XML format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="peppol">PEPPOL UBL Format</SelectItem>
                <SelectItem value="legacy">Legacy XML Format</SelectItem>
                <SelectItem value="ketenstandaard">Ketenstandaard Format</SelectItem>
                <SelectItem value="agp">AGP Format</SelectItem>
              </SelectContent>
            </Select>
            {existingRulesCount > 0 && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
                <p className="text-sm text-amber-800">
                  <strong>⚠️ Format Locked:</strong> This workflow has {existingRulesCount} existing rule(s). 
                  To change the XML format, you must first delete all existing rules to prevent data inconsistency.
                </p>
              </div>
            )}
            <div className="mt-3 p-3 bg-muted rounded-md">
              <p className="text-sm text-muted-foreground">
                <strong>PEPPOL:</strong> Standard UBL invoice format with fields like InvoiceNumber, PayableAmount, TaxAmount, etc.
                <br />
                <strong>Legacy:</strong> Custom XML format with Field elements and Name attributes.
                <br />
                <strong>Ketenstandaard:</strong> Dutch retail standard format with fields like Factuurnummer, Projectnummer, BTW bedrag, etc.
                <br />
                <strong>AGP:</strong> AGP format with Glyder metadata, GrootBoekRegels, ArtikelRegels, and MetaData01-16 fields.
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="fallback-step">Fallback Step</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Select a fallback step to route documents to when no matching rules are found. 
              This should typically be a department step where the document can be manually processed.
            </p>
            <Select
              value={selectedFallbackStepId || "none"}
              onValueChange={(value) => setSelectedFallbackStepId(value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a fallback step (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No fallback step</SelectItem>
                {workflowSteps.map((step) => (
                  <SelectItem key={step.id} value={step.id}>
                    {step.step_name || step.name} ({step.step_type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {workflowSteps.length === 0 && (
              <p className="text-sm text-amber-600 mt-2">
                No workflow steps found. Create workflow steps first.
              </p>
            )}

            {selectedFallbackStepId && selectedFallbackStepId !== "none" && (
              <div className="mt-3 p-3 bg-blue-50 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>Fallback Step Behavior:</strong> When no decision rules match or department 
                  routing fails, the workflow will automatically route to this step.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-between">
            {onBack && (
              <Button variant="outline" onClick={onBack}>
                Back to Workflow
              </Button>
            )}
            <Button onClick={saveSettings} disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}